/**
 * Tests for the p4m/no-compat-classes template-lint rule. Run with `npm run test:lint-rules` (node:test).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Linter from 'ember-template-lint';
import plugin from './plugin.mjs';
import compatClasses from './compat-classes.mjs';
import { createRule } from './no-compat-classes.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..');

const RULE = 'p4m/no-compat-classes';

async function lint(source, severity = 'warn', classes) {
  const rulePlugin = classes
    ? { name: 'p4m-test', rules: { [RULE]: createRule(classes) } }
    : plugin;
  const linter = new Linter({
    workingDir: root,
    config: { plugins: [rulePlugin], rules: { [RULE]: severity } },
  });
  const results = await linter.verify({
    source,
    filePath: 'app/templates/x.hbs',
  });
  return results.map(({ message, severity: level, line, column }) => ({
    name: message.match(/^`([^`]+)`/)[1],
    severity: level,
    line,
    column,
  }));
}

const names = (results) => results.map((result) => result.name);

describe('p4m/no-compat-classes', () => {
  it('reports the retired icon font classes as errors', async () => {
    const results = await lint(
      '<i class="fa fa-users"></i><i class="ion ion-md-home"></i><i class="fatal"></i>',
    );
    assert.deepStrictEqual(names(results), ['fa', 'fa-users', 'ion', 'ion-md-home']);
    assert.ok(results.every((result) => result.severity === 2));
  });

  it('reports a listed class in a class attribute as an error', async () => {
    const results = await lint(
      '<div class="box my-box">\n  <span class="row"></span>\n</div>',
    );
    assert.deepStrictEqual(results, [
      { name: 'box', severity: 2, line: 1, column: 12 },
      { name: 'row', severity: 2, line: 2, column: 15 },
    ]);
  });

  it('stays clean for classes that are not listed', async () => {
    assert.deepStrictEqual(
      await lint(
        '<div class="my-box active {{this.extra}}"><AppUi::Box /></div>',
      ),
      [],
    );
  });

  it('checks text around mustaches, but not a class name glued to a dynamic part', async () => {
    const results = await lint(
      '<div class="btn col-md-{{this.size}} {{this.x}}box pull-right"></div>',
    );
    assert.deepStrictEqual(names(results), ['btn', 'pull-right']);
  });

  it('checks string literals in if, unless and concat', async () => {
    const template =
      '<div class="{{if this.a "label label-info" "plain"}} {{unless this.b "hidden"}} ' +
      '{{concat "form-group " "has-" this.state}}"></div>';
    assert.deepStrictEqual(names(await lint(template)), [
      'label',
      'label-info',
      'hidden',
      'form-group',
    ]);
  });

  it('ignores the condition of if and literals of other helpers', async () => {
    const template =
      '<div class="{{if (eq this.state "box") "mine"}} {{t "btn"}}"></div>';
    assert.deepStrictEqual(await lint(template), []);
  });

  it('checks @class arguments and class= hash pairs', async () => {
    const template =
      '<Foo @class="btn" @title="btn" />{{bar class="table"}}{{#baz class="nav"}}{{/baz}}' +
      '{{yield (hash item=(component "qux" class="box"))}}';
    assert.deepStrictEqual(names(await lint(template)), [
      'btn',
      'table',
      'nav',
      'box',
    ]);
  });

  it('reports a class under error as an error while the rule is a warning', async () => {
    const results = await lint('<div class="btn box"></div>', 'warn', {
      'components/_box.scss': { warn: ['box'], error: [] },
      'components/_buttons.scss': { warn: [], error: ['btn'] },
    });
    assert.deepStrictEqual(
      results.map(({ name, severity }) => [name, severity]),
      [
        ['btn', 2],
        ['box', 1],
      ],
    );
  });

  it('is off when the rule is off', async () => {
    assert.deepStrictEqual(await lint('<div class="box"></div>', 'off'), []);
  });
});

describe('compat-classes.mjs', () => {
  it('lists each class once', () => {
    const all = Object.values(compatClasses).flatMap(({ warn, error }) => [
      ...warn,
      ...error,
    ]);
    assert.deepStrictEqual(
      all.filter((name, i) => all.indexOf(name) !== i),
      [],
    );
  });

  it('has no warn entries left (Phase 4 step 8)', () => {
    for (const [file, { warn }] of Object.entries(compatClasses)) {
      assert.deepStrictEqual(warn, [], file);
    }
  });

  it('matches the class table in docs/ui/design-system.md section 17', () => {
    const doc = fs.readFileSync(
      path.join(root, 'docs/ui/design-system.md'),
      'utf8',
    );
    for (const [file, { warn, error }] of Object.entries(compatClasses)) {
      const row = doc
        .split('\n')
        .find((line) => line.startsWith(`| \`${file}\` |`));
      assert.ok(row, `design-system.md has no row for ${file}`);
      const documented = [...row.matchAll(/`\.([^`]+)`/g)].map(
        (match) => match[1],
      );
      assert.deepStrictEqual(
        documented.sort(),
        [...warn, ...error].sort(),
        file,
      );
    }
  });
});
