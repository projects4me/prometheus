import assert from 'node:assert/strict';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, describe, it } from 'node:test';
import { checkStyles, runCheck } from './check-styles.mjs';

const APP = `@use 'sass:meta';
@layer settings, base, vendor, legacy, layout, components, modules, pages, utilities;
@import url(https://fonts.googleapis.com/css?family=Source+Sans+Pro:300);
@import 'settings/index';
@layer vendor {
  @import 'vendor/index';
}
@layer base {
  @import 'base/index';
}
@layer layout {
  @import 'layout/index';
}
@layer legacy {
  @import 'legacy/index';
}
@layer components {
  @import 'components/index';
}
@layer modules {
  @import 'modules/index';
}
@layer pages {
  @import 'pages/index';
}
@layer utilities {
  @import 'utilities/index';
}
@import 'custom.scss'; // custom
`;

const dirs = [];
/** Builds a tree under a temp dir: the valid app.scss plus `files` (path under app/styles -> content). */
function fixture(files = {}, record = {}, app = APP, guards = {}) {
  const root = mkdtempSync(join(tmpdir(), 'check-styles-'));
  dirs.push(root);
  const all = {
    'app.scss': app,
    'components/a.scss': '.a { color: red; }\n',
    ...files,
  };
  for (const [rel, content] of Object.entries(all)) {
    const path = join(root, 'app', 'styles', rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
  }
  const recordPath = join(root, 'legacy-styles.json');
  writeFileSync(recordPath, JSON.stringify(record));
  writeFileSync(join(root, 'style-guards.json'), JSON.stringify(guards));
  return { root, recordPath };
}
const run = (files, record, app, guards) => {
  const f = fixture(files, record, app, guards);
  return checkStyles(f.root, f.recordPath);
};

after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

describe('check-styles', () => {
  it('passes a clean tree', () => {
    assert.deepEqual(run().problems, []);
  });

  it('fails a style file outside the layer folders', () => {
    const { problems } = run({ 'stray.scss': '.a { color: red; }' });
    assert.match(
      problems.join(),
      /stray\.scss: a style file must be inside a layer folder/,
    );
  });

  it('fails a style file in an unknown folder', () => {
    const { problems } = run({ 'other/a.css': '.a { color: red; }' });
    assert.match(
      problems.join(),
      /other\/a\.css: "other" is not a layer folder/,
    );
  });

  it('fails !important in a layer, not in vendor or legacy or comments', () => {
    const { problems } = run(
      {
        'modules/a.scss': '.a { color: red !important; }',
        'vendor/a.scss': '.a { color: red !important; }',
        'legacy/a.scss': '.a { color: red !important; }',
        'pages/a.scss':
          '// no !important here\n/* nor !important here */\n.a { color: red; }',
      },
      { 'legacy/a.scss': 1 },
      APP,
      { important: { 'legacy/a.scss': 1 } },
    );
    assert.deepEqual(problems, [
      'modules/a.scss:1: !important is only allowed in vendor/ and legacy/',
    ]);
  });

  it('fails hex colours outside settings and vendor, not in comments or selectors', () => {
    const { problems } = run({
      'settings/a.scss': '$c: #fff;',
      'vendor/a.scss': '.a { color: #fff; }',
      'modules/a.scss': '.a {\n  color: #FFF;\n}',
      'pages/a.scss': '$c: #a1b2c3;',
      'utilities/a.scss': '// #fff\n#abc { color: red; }',
    });
    assert.deepEqual(problems, [
      'modules/a.scss:2: hex colours belong in settings/ (use a variable or a --p4m- token)',
      'pages/a.scss:1: hex colours belong in settings/ (use a variable or a --p4m- token)',
    ]);
  });

  it('fails a legacy file that is not in the record', () => {
    const { problems } = run({ 'legacy/new.scss': '.a { color: red; }\n' });
    assert.match(problems.join(), /legacy\/new\.scss: new file in legacy/);
  });

  it('fails a legacy file that grew', () => {
    const { problems } = run(
      { 'legacy/a.scss': 'a\nb\nc\n' },
      { 'legacy/a.scss': 2 },
    );
    assert.match(
      problems.join(),
      /legacy\/a\.scss: legacy file grew from 2 to 3 lines/,
    );
  });

  it('lets a legacy file shrink and returns the lower record', () => {
    const { problems, record } = run(
      { 'legacy/a.scss': 'a\n' },
      { 'legacy/a.scss': 2, 'legacy/gone.scss': 4 },
    );
    assert.deepEqual(problems, []);
    assert.deepEqual(record, { 'legacy/a.scss': 1 });
  });

  it('fails app.scss with a style rule in it', () => {
    const { problems } = run({}, {}, APP + '.a { color: red; }\n');
    assert.match(problems.join(), /app\.scss:\d+: only the layer order/);
  });

  it('fails app.scss with a wrong layer order', () => {
    const { problems } = run(
      {},
      {},
      APP.replace('settings, base, vendor', 'base, settings, vendor'),
    );
    assert.match(problems.join(), /the layer order must be/);
  });

  it('fails app.scss importing another layer inside a layer block', () => {
    const { problems } = run(
      {},
      {},
      APP.replace("@import 'base/index';", "@import 'pages/index';"),
    );
    assert.match(
      problems.join(),
      /"pages\/index" is imported inside @layer base/,
    );
  });

  it('fails app.scss importing a layer index outside its block', () => {
    const { problems } = run({}, {}, APP + "@import 'pages/index';\n");
    assert.match(problems.join(), /must be imported inside @layer pages/);
  });

  it('fails a one-line rule with a hex colour', () => {
    const { problems } = run({ 'modules/a.scss': '.a { color: #fff; }\n' });
    assert.match(problems.join(), /modules\/a\.scss:1: hex colours/);
  });

  it('ignores hex-like ids in selectors, url() and strings', () => {
    const css =
      '.x:not(#bad),\n.y:is(#fade, #add) {\n  background: url(#frag);\n  content: "#fff";\n}\n';
    assert.deepEqual(run({ 'modules/a.scss': css }).problems, []);
  });

  it('sees !important after a protocol-relative url', () => {
    const { problems } = run({
      'modules/a.scss': '.a { background: url(//x/a.png) !important; }\n',
    });
    assert.match(problems.join(), /!important is only allowed/);
  });

  it('runCheck notes a lowerable record without failing or writing, and --update lowers it', () => {
    const f = fixture({ 'legacy/a.scss': 'a\n' }, { 'legacy/a.scss': 2 });
    const before = readFileSync(f.recordPath, 'utf8');
    const r = runCheck(f.root, f.recordPath);
    assert.deepEqual(r.problems, []);
    assert.match(r.message, /can be lowered/);
    assert.equal(readFileSync(f.recordPath, 'utf8'), before);
    assert.deepEqual(runCheck(f.root, f.recordPath, true).problems, []);
    assert.deepEqual(JSON.parse(readFileSync(f.recordPath, 'utf8')), {
      'legacy/a.scss': 1,
    });
    assert.deepEqual(runCheck(f.root, f.recordPath).problems, []);
  });

  it('runCheck fails a count that went up and a new vendor/ !important, but not a lower count', () => {
    const up = fixture({ 'legacy/a.scss': 'a\nb\n' }, { 'legacy/a.scss': 1 });
    assert.match(runCheck(up.root, up.recordPath).problems.join(), /grew/);
    const vendor = fixture(
      { 'vendor/v.scss': '.a { color: red !important; }\n' },
      {},
    );
    assert.match(
      runCheck(vendor.root, vendor.recordPath).problems.join(),
      /new or higher entries to record \(important\/vendor\/v\.scss\)/,
    );
  });
});
