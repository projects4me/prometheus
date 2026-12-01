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
import { fileURLToPath } from 'node:url';
import { after, describe, it } from 'node:test';
import { runCheck, stripComments } from './check-styles.mjs';
import { compareGuards, findGuardHits } from './style-guards.mjs';

const hits = (layer, text) => findGuardHits(layer, stripComments(text));
/** Hits of one guard for one file under `<layer>/a.scss`, compared with `record`; returns the problems. */
const problems = (layer, text, record = {}) =>
  compareGuards({ [`${layer}/a.scss`]: hits(layer, text) }, record).problems;

describe('!important ratchet', () => {
  it('fails when a recorded file gains one, and names the lines', () => {
    const css = '.a { color: red !important; }\n.b { top: 0 !important; }';
    assert.deepEqual(
      problems('legacy', css, { important: { 'legacy/a.scss': 1 } }),
      ['legacy/a.scss: 2 !important (line 1, 2), the record allows 1'],
    );
  });

  it('fails a legacy file gaining its first, but records a new vendor file', () => {
    const css = '.a { color: red !important; }';
    assert.match(
      problems('legacy', css).join(),
      /legacy\/a\.scss: 1 !important .*the record allows none/,
    );
    const { problems: p, record } = compareGuards({
      'vendor/a.scss': hits('vendor', css),
    });
    assert.deepEqual(p, []);
    assert.deepEqual(record.important, { 'vendor/a.scss': 1 });
  });

  it('fails a recorded vendor file whose count goes up', () => {
    const css = '.a { color: red !important; top: 0 !important; }';
    assert.match(
      problems('vendor', css, { important: { 'vendor/a.scss': 1 } }).join(),
      /vendor\/a\.scss: 2 !important/,
    );
  });

  it('ignores !important inside a string', () => {
    assert.deepEqual(
      hits('legacy', '.a::after { content: "!important"; }').important,
      [],
    );
  });

  it('ignores comments, and leaves other layers to the layer check', () => {
    assert.deepEqual(hits('legacy', '// !important\n.a { color: red; }'), {
      important: [],
      genericClasses: [],
      stackedVariants: [],
      zIndex: [],
      borderRadius: [],
    });
    assert.equal(
      hits('modules', '.a { color: red !important; }').important,
      undefined,
    );
  });

  it('lowers the record when a file shrinks or loses them all', () => {
    const { problems: p, record } = compareGuards(
      { 'legacy/a.scss': hits('legacy', '.a { color: red !important; }') },
      { important: { 'legacy/a.scss': 3, 'legacy/b.scss': 2 } },
    );
    assert.deepEqual(p, []);
    assert.deepEqual(record.important, { 'legacy/a.scss': 1 });
  });
});

describe('bare generic classes', () => {
  it('fails each generic class in a selector, on its own line', () => {
    const css =
      '.list .active { color: red; }\n.x {\n  &.open,\n  li.header { top: 0; }\n}';
    assert.deepEqual(hits('components', css).genericClasses, [1, 3, 4]);
    assert.match(
      problems('components', css).join(),
      /components\/a\.scss: 3 bare generic class selector\(s\) \(line 1, 3, 4\), the record allows none; use the root__part/,
    );
  });

  it('allows state classes, longer names, pseudo-classes, attributes, strings, comments and vendor', () => {
    const css = [
      '.x.is-active, .active-row, .search-box, a:active { top: 0; }',
      '[data-state="open"] { top: 0; }',
      '.x::after { content: ".open"; }',
      '// .active { }',
      '.x-#{$name} { top: 0; }',
    ].join('\n');
    assert.deepEqual(hits('components', css).genericClasses, []);
    assert.equal(hits('vendor', '.open { top: 0; }').genericClasses, undefined);
  });

  it('passes a recorded count and fails one more', () => {
    const css = '.main { top: 0; }\n.side { top: 0; }';
    const record = { genericClasses: { 'pages/a.scss': 2 } };
    assert.deepEqual(problems('pages', css, record), []);
    assert.match(
      problems('pages', css + '\n.empty { top: 0; }', record).join(),
      /pages\/a\.scss: 3 bare generic/,
    );
  });
});

describe('stacked variants', () => {
  it('fails two classes that must meet', () => {
    assert.deepEqual(
      hits(
        'layout',
        '.box.box-primary { top: 0; }\n.btn.x.btn-lg > a { top: 0; }',
      ).stackedVariants,
      [1, 2],
    );
    assert.match(
      problems('layout', '.box.box-primary { top: 0; }').join(),
      /layout\/a\.scss: 1 stacked variant selector\(s\) \(line 1\), the record allows none/,
    );
  });

  it('allows a --variant on its root, a state class and descendants', () => {
    const css =
      '.app-ui-box.app-ui-box--primary, .tab.is-active, .box .box-primary { top: 0; }';
    assert.deepEqual(hits('components', css).stackedVariants, []);
  });
});

describe('raw z-index', () => {
  it('fails numbers and Sass variables outside settings and vendor', () => {
    const css =
      '.a {\n  z-index: 10;\n}\n.b { z-index: $z; }\n.c { z-index: -1; }';
    assert.deepEqual(hits('components', css).zIndex, [2, 4, 5]);
    assert.match(
      problems('components', css).join(),
      /components\/a\.scss: 3 raw z-index value\(s\) \(line 2, 4, 5\), the record allows none; use a --p4m-z-\* token/,
    );
    assert.equal(hits('settings', css).zIndex, undefined);
    assert.equal(hits('vendor', css).zIndex, undefined);
  });

  it('allows tokens and keywords', () => {
    const css =
      '.a { z-index: var(--p4m-z-modal); }\n.b { z-index: auto; }\n.c { z-index: inherit !important; }';
    assert.deepEqual(hits('legacy', css).zIndex, []);
  });

  it('fails a token with a raw fallback or arithmetic', () => {
    const css =
      '.a { z-index: var(--p4m-z-modal, 10); }\n.b { z-index: calc(var(--p4m-z-modal) + 1); }';
    assert.deepEqual(hits('layout', css).zIndex, [1, 2]);
  });

  it('ignores Sass variables and mixin arguments named z-index', () => {
    const css = '$z-index: 5;\n.a { @include layer($z-index: 5); }';
    assert.deepEqual(hits('layout', css).zIndex, []);
  });
});

describe('raw border-radius', () => {
  it('fails raw values in border-radius and its longhands', () => {
    const css =
      '.a { border-radius: 4px; }\n.b { border-top-left-radius: 0.3rem; }\n.c { border-radius: var(--toggle-radius); }';
    assert.deepEqual(hits('modules', css).borderRadius, [1, 2, 3]);
    assert.match(
      problems('modules', css).join(),
      /use a --p4m-radius-\* token/,
    );
    assert.equal(hits('settings', css).borderRadius, undefined);
  });

  it('allows tokens, 0, 50% and keywords', () => {
    const css = [
      '.a { border-radius: var(--p4m-radius-card); }',
      '.b { border-radius: var(--p4m-radius-1) var(--p4m-radius-2) / var(--p4m-radius-3); }',
      '.c { border-radius: 0; }',
      '.d { border-radius: 50%; }',
      '.e { border-bottom-right-radius: inherit; }',
    ].join('\n');
    assert.deepEqual(hits('components', css).borderRadius, []);
  });

  it('fails vendor-prefixed border-radius', () => {
    const css =
      '.a { -webkit-border-radius: 4px; }\n.b { -moz-border-radius: 2px; }';
    assert.deepEqual(hits('components', css).borderRadius, [1, 2]);
  });
});

const dirs = [];
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })));

describe('the guard record', () => {
  it('runCheck notes a lowerable guard record without failing or writing, and --update lowers it', () => {
    const root = mkdtempSync(join(tmpdir(), 'style-guards-'));
    dirs.push(root);
    const path = join(root, 'app', 'styles', 'components', 'a.scss');
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, '.a { z-index: 1; }\n');
    const recordPath = join(root, 'legacy-styles.json');
    const guardsPath = join(root, 'style-guards.json');
    writeFileSync(recordPath, '{}');
    writeFileSync(
      guardsPath,
      JSON.stringify({ zIndex: { 'components/a.scss': 2 } }),
    );
    // app.scss is missing in this tree, so only the record matters: check the note, then update.
    const before = readFileSync(guardsPath, 'utf8');
    const { problems: p, message } = runCheck(root, recordPath);
    assert.deepEqual(p, []);
    assert.match(message, /style-guards\.json can be lowered/);
    assert.equal(readFileSync(guardsPath, 'utf8'), before);
    runCheck(root, recordPath, true);
    assert.deepEqual(JSON.parse(readFileSync(guardsPath, 'utf8')).zIndex, {
      'components/a.scss': 1,
    });
  });

  it('passes on this checkout with the checked-in records', () => {
    const root = join(fileURLToPath(import.meta.url), '..', '..');
    const { problems: p } = runCheck(
      root,
      join(root, 'scripts', 'legacy-styles.json'),
    );
    assert.deepEqual(p, []);
  });
});
