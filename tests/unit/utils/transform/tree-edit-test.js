import { module, test } from 'qunit';
import { catalog } from 'prometheus/utils/transform/catalog';
import {
  NODE_FORMS,
  callOf,
  emptyNodeFor,
  errorPath,
  functionGroupsFor,
  insertAt,
  literalTypesFor,
  nodeAt,
  readNode,
  removeAt,
  renameKey,
  replaceAt,
  writeNode,
} from 'prometheus/utils/transform/tree-edit';
import treeErrors, { LOCAL_CODES } from 'prometheus/utils/transform/tree-errors';

const CONCAT = {
  concat: [{ field: 'issue.subject' }, ' (', { field: 'issue.number' }, ')'],
};

module('Unit | Utility | transform/tree-edit', function () {
  test('readNode reads each form and writeNode writes it back unchanged', function (assert) {
    let trees = [
      'text',
      12,
      { decimal: '12.50' },
      true,
      null,
      { field: 'issue.subject' },
      CONCAT,
      { upper: [{ trim: [' a '] }] },
      [1, 2],
      { a: 1, b: 2 },
    ];
    for (let tree of trees) {
      assert.deepEqual(writeNode(readNode(tree)), tree, JSON.stringify(tree));
    }
    assert.deepEqual(readNode({ decimal: '1.5' }), {
      form: NODE_FORMS.LITERAL,
      type: 'decimal',
      value: '1.5',
    });
    assert.strictEqual(readNode([1]).form, NODE_FORMS.LIST);
    assert.strictEqual(readNode({ object: {} }).form, NODE_FORMS.OBJECT);
    assert.strictEqual(readNode({ object: 5 }).form, NODE_FORMS.OTHER);
    assert.deepEqual(readNode(CONCAT).args, CONCAT.concat);
  });

  test('replaceAt, insertAt and removeAt edit by path and leave the rest as it was', function (assert) {
    let tree = { upper: [CONCAT] };
    let replaced = replaceAt(tree, [0, 1], ' - ');
    assert.deepEqual(replaced, {
      upper: [
        {
          concat: [
            { field: 'issue.subject' },
            ' - ',
            { field: 'issue.number' },
            ')',
          ],
        },
      ],
    });
    assert.strictEqual(nodeAt(replaced, [0, 0]), CONCAT.concat[0], 'untouched nodes are the same objects');
    assert.deepEqual(tree, { upper: [CONCAT] }, 'the input tree is not changed');
    assert.deepEqual(replaceAt(tree, [], 'x'), 'x', 'the root');
    assert.deepEqual(insertAt(tree, [0, 4], '!').upper[0].concat, [
      ...CONCAT.concat,
      '!',
    ]);
    assert.deepEqual(insertAt(tree, [0, 0], '>').upper[0].concat[0], '>');
    assert.deepEqual(removeAt(tree, [0, 1]).upper[0].concat, [
      { field: 'issue.subject' },
      { field: 'issue.number' },
      ')',
    ]);
    assert.throws(() => removeAt(tree, []), /no parent/);
    assert.throws(() => replaceAt('text', [0], 'x'), /Only a call, a list or an object/);
  });

  test('empty nodes and offers follow the parameter type', function (assert) {
    assert.deepEqual(literalTypesFor('string|number'), [
      'string',
      'integer',
      'decimal',
      'null',
    ]);
    assert.deepEqual(literalTypesFor('boolean'), ['boolean', 'null']);
    assert.deepEqual(literalTypesFor(), [
      'string',
      'integer',
      'decimal',
      'boolean',
      'null',
    ]);
    assert.deepEqual(literalTypesFor('list'), ['null']);
    assert.strictEqual(emptyNodeFor('string|number'), '');
    assert.strictEqual(emptyNodeFor('integer'), 0);
    assert.deepEqual(emptyNodeFor('decimal'), { decimal: '0' });
    assert.false(emptyNodeFor('boolean'));
    assert.strictEqual(emptyNodeFor('list'), null);
    let booleans = functionGroupsFor(catalog, 'boolean');
    assert.true(booleans.length > 0);
    assert.ok(
      booleans.every(({ definitions }) =>
        definitions.every((definition) =>
          ['boolean', 'any'].some((type) => definition.returns.includes(type)),
        ),
      ),
      'only functions whose result could be a boolean',
    );
    assert.ok(
      functionGroupsFor(catalog)
        .find(({ name }) => name === 'strings')
        .definitions.some(({ name }) => name === 'concat'),
    );
  });

  test('callOf keeps the arguments that still fit and fills the required ones', function (assert) {
    assert.deepEqual(callOf(catalog.get('concat'), null), { concat: [''] });
    assert.deepEqual(callOf(catalog.get('upper'), { concat: ['a', 'b'] }), {
      upper: ['a'],
    });
    assert.deepEqual(callOf(catalog.get('concat'), { upper: [true] }), {
      concat: [''],
    });
  });

  test('errorPath is the path validate names for the node', function (assert) {
    assert.strictEqual(errorPath('', CONCAT), 'concat');
    assert.strictEqual(errorPath('concat[0]', { field: 'a' }), 'concat[0].field');
    assert.strictEqual(errorPath('concat[1]', ' ('), 'concat[1]');
    assert.strictEqual(errorPath('', { decimal: '1' }), 'decimal');
  });
});

module('Unit | Utility | transform/tree-errors', function () {
  test('a valid tree has no problems', function (assert) {
    let result = treeErrors(CONCAT, {
      fields: ['issue.subject', 'issue.number'],
    });
    assert.true(result.valid);
    assert.deepEqual(result.problems, []);
    assert.deepEqual(
      [...result.nodePaths],
      [
        'concat',
        'concat[0].field',
        'concat[1]',
        'concat[2].field',
        'concat[3]',
      ],
    );
  });

  test('a wrong argument type is reported at its node', function (assert) {
    let result = treeErrors({ concat: ['a', true] });
    assert.false(result.valid);
    assert.strictEqual(result.problems.length, 1);
    assert.strictEqual(result.problems[0].path, 'concat[1]');
    assert.ok(result.problems[0].message.includes('must be string|number'));
  });

  test('an empty or unknown field gets the local message', function (assert) {
    let result = treeErrors(
      { concat: [{ field: '' }, { field: 'issue.gone' }] },
      { fields: ['issue.subject'] },
    );
    assert.deepEqual(result.problems, [
      { path: 'concat[0].field', code: LOCAL_CODES.REQUIRED },
      { path: 'concat[1].field', code: LOCAL_CODES.UNKNOWN_FIELD },
    ]);
    assert.true(
      treeErrors({ field: 'issue.any' }).valid,
      'with no field list any path is accepted',
    );
  });

  test('lists and objects are edited by index and key, a single key written wrapped', function (assert) {
    let tree = { concat: [[1, 'a'], { a: 1, b: { object: { c: 2 } } }] };
    assert.deepEqual(insertAt(tree, [0, 2], 'x').concat[0], [1, 'a', 'x']);
    assert.deepEqual(removeAt(tree, [0, 0]).concat[0], ['a']);
    assert.deepEqual(replaceAt(tree, [1, 'a'], 5).concat[1], { a: 5, b: { object: { c: 2 } } });
    assert.deepEqual(insertAt(tree, [1, 'd'], null).concat[1].d, null);
    assert.deepEqual(removeAt(tree, [1, 'a']).concat[1], { object: { b: { object: { c: 2 } } } });
    assert.deepEqual(Object.keys(renameKey(tree, [1], 'a', 'z').concat[1]), ['z', 'b']);
    assert.deepEqual(nodeAt(tree, [1, 'b', 'c']), 2);
    assert.deepEqual(tree.concat[0], [1, 'a'], 'the tree is not changed');
    assert.deepEqual(writeNode(readNode({ object: { a: 1, b: 2 } })), { a: 1, b: 2 });
  });

  test('treeErrors reaches the nodes of lists and objects', function (assert) {
    let { nodePaths } = treeErrors({ concat: [[{ field: 'a.b' }], { x: 1, y: 2 }] }, { catalog });
    assert.true(nodePaths.has('concat[0][0].field'));
    assert.true(nodePaths.has('concat[1].y'));
  });
});
