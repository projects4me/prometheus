import { module, test } from 'qunit';
import WorkflowGraph from 'prometheus/utils/workflow/graph';
import { actorPaths, buildConfig, configFields, isBranchCount, isDuration, isExpression, isPositiveWhole, invalidNames, toDraft, triggerFields, variableNames, VARIABLE_PATTERN, withVariables } from 'prometheus/utils/workflow/node-config';

module('Unit | Utility | workflow node config', function () {
  test('lists the settings of each kind', function (assert) {
    assert.deepEqual(configFields('actor', 'ask_user').map(field => field.name), ['userId', 'question', 'deadline']);
    assert.deepEqual(configFields('trigger', 'schedule'), [{ name: 'cron', type: 'cron', required: true }]);
    assert.deepEqual(configFields('trigger', 'issue.created'), [], 'trigger events take no settings');
    assert.deepEqual(configFields('action', 'end'), []);
  });

  test('builds the config Gaia takes from a draft', function (assert) {
    assert.deepEqual(
      buildConfig('actor', 'run_agent', { agentId: '7', prompt: '  Fix {issue.subject} ', session: '', model: null, stray: 'x' }),
      { agentId: '7', prompt: 'Fix {issue.subject}' },
      'unset settings and settings the kind does not take are left out'
    );
    assert.deepEqual(
      buildConfig('condition', 'filter', { conditions: [
        { field: 'issue.status', operator: 'equals', value: 'Done' },
        { field: 'issue.assignee', operator: 'empty', value: 'ignored' }
      ] }),
      { conditions: [
        { field: 'issue.status', operator: 'equals', value: 'Done' },
        { field: 'issue.assignee', operator: 'empty' }
      ] },
      'operators that take no value drop it'
    );
    assert.deepEqual(
      buildConfig('condition', 'switch', { cases: [{ key: ' bug ', conditions: [{ field: 'issue.typeId', operator: 'equals', value: '1' }] }] }),
      { cases: [{ key: 'bug', conditions: [{ field: 'issue.typeId', operator: 'equals', value: '1' }] }] }
    );
    assert.deepEqual(buildConfig('condition', 'filter', { conditions: [] }), {}, 'an empty list is unset');
  });

  test('timer steps take a duration or a date, and ask user an optional deadline', function (assert) {
    assert.deepEqual(configFields('timer', 'delay'), [{ name: 'duration', type: 'duration', required: true }]);
    assert.deepEqual(configFields('timer', 'wait_until'), [{ name: 'until', type: 'text', required: true }]);
    assert.deepEqual(buildConfig('timer', 'delay', { duration: ' PT15M ' }), { duration: 'PT15M' });
    assert.deepEqual(buildConfig('actor', 'ask_user', { userId: '1', question: 'Ok?', deadline: '' }), { userId: '1', question: 'Ok?' });
    ['PT15M', 'PT2H', 'P2D', 'P1DT12H'].forEach(value => assert.true(isDuration(value), value));
    ['', 'P', 'PT', '15 minutes', 'PT15'].forEach(value => assert.false(isDuration(value), value));
  });

  test('tells expressions from ids', function (assert) {
    assert.true(isExpression('{issue.assignee}'));
    assert.true(isExpression(' {role:Developer} '));
    assert.false(isExpression('42'));
    assert.false(isExpression('Fix {issue.subject}'));
  });

  test('offers the payload paths of the graph\'s triggers once each', function (assert) {
    let nodes = [
      { category: 'trigger', kind: 'issue.created' },
      { category: 'trigger', kind: 'issue.status.changed' },
      { category: 'action', kind: 'end' }
    ];
    let events = [
      { name: 'issue.created', fields: [{ path: 'projectId', type: 'string' }, { path: 'issue.subject', type: 'string' }] },
      { name: 'issue.status.changed', fields: [{ path: 'projectId', type: 'string' }, { path: 'changes.status.after', type: 'string' }] },
      { name: 'comment.added', fields: [{ path: 'comment.id', type: 'string' }] }
    ];
    assert.deepEqual(triggerFields(nodes, events).map(field => field.path), ['projectId', 'issue.subject', 'changes.status.after']);
    assert.deepEqual(triggerFields([{ category: 'action', kind: 'end' }], events), [], 'no trigger, no paths');
  });

  test('applying a switch without a case drops the connection from its port', function (assert) {
    let graph = new WorkflowGraph();
    let choice = graph.addNode('condition', 'switch', 0, 0);
    let end = graph.addNode('action', 'end', 0, 100);
    graph.updateNode(choice, 'Pick', { cases: [{ key: 'bug', conditions: [] }] });
    graph.connect(choice, 'bug', end);
    graph.connect(choice, 'default', end);
    assert.strictEqual(graph.edges.length, 2);

    graph.updateNode(choice, 'Pick', { cases: [] });
    assert.strictEqual(choice.name, 'Pick');
    assert.deepEqual(graph.edges.map(edge => edge.port), ['default']);
  });

  test('lists the payload paths that may name a user or an agent', function (assert) {
    assert.deepEqual(
      actorPaths([
        { path: 'issue.assignee', type: 'string' },
        { path: 'issue.subject', type: 'string' },
        { path: 'actor.id', type: 'string' },
        { path: 'issue.reportedUser', type: 'string' },
        { path: 'issue.projectId', type: 'string' },
        { path: 'issue.status', type: 'string' }
      ]),
      ['issue.assignee', 'actor.id', 'issue.reportedUser', 'issue.projectId']
    );
    assert.deepEqual(actorPaths(), []);
  });
});

module('Unit | Utility | workflow join config', function () {
  test('a join defaults to all and sends count only for n, as strings', function (assert) {
    assert.deepEqual(buildConfig('flow', 'join', {}), { mode: 'all' });
    assert.deepEqual(buildConfig('flow', 'join', { mode: 'any', count: '3' }), { mode: 'any' });
    assert.deepEqual(buildConfig('flow', 'join', { mode: 'n', count: 3 }), { mode: 'n', count: '3' });
    assert.deepEqual(buildConfig('flow', 'parallel_split', { mode: 'n' }), {});
  });

  test('a branch count is a whole number of 2 or more', function (assert) {
    assert.ok(isBranchCount('2'));
    assert.notOk(isBranchCount('1'));
    assert.notOk(isBranchCount('2.5'));
    assert.notOk(isBranchCount(''));
  });
});

module('Unit | Utility | workflow retry override config', function () {
  test('retry is sent only on steps that can fail, without empty settings, as strings', function (assert) {
    assert.deepEqual(buildConfig('action', 'notify', { userId: '1', message: 'x', retry: { maxAttempts: 3, backoffBase: '', backoffMax: ' 60 ' } }),
      { userId: '1', message: 'x', retry: { maxAttempts: '3', backoffMax: '60' } });
    assert.notOk('retry' in buildConfig('action', 'notify', { userId: '1', message: 'x', retry: { maxAttempts: '' } }), 'all empty saves no key');
    assert.notOk('retry' in buildConfig('flow', 'join', { retry: { maxAttempts: '2' } }), 'a join does not fail on its own');
  });

  test('whole numbers of 1 or more are valid', function (assert) {
    assert.true(isPositiveWhole('1'));
    assert.false(isPositiveWhole('0'));
    assert.false(isPositiveWhole('1.5'));
    assert.false(isPositiveWhole('-2'));
  });
});

module('Unit | Utility | workflow transform step config', function () {
  const outputs = { x: { expr: { concat: [{ field: 'issue.subject' }, '!'] } }, y: { expr: 3 } };

  test('outputs are rows in the draft and an object of expressions when saved', function (assert) {
    let draft = toDraft('action', 'transform', { outputs });
    assert.deepEqual(draft.outputs.map(row => row.name), ['x', 'y']);
    assert.deepEqual(buildConfig('action', 'transform', draft), { outputs });
  });

  test('names start with a letter or underscore', function (assert) {
    assert.false(invalidNames([{ name: 'a_1' }, { name: '_b' }], VARIABLE_PATTERN));
    assert.true(invalidNames([{ name: '1a' }], VARIABLE_PATTERN));
    assert.true(invalidNames([{ name: 'a' }, { name: 'a' }], VARIABLE_PATTERN), 'twice');
  });

  test('later steps see the computed values as vars paths', function (assert) {
    let nodes = [{ category: 'action', kind: 'transform', config: { outputs } }, { category: 'action', kind: 'notify', config: {} }];
    assert.deepEqual(variableNames(nodes), ['x', 'y']);
    assert.deepEqual(withVariables([{ path: 'issue.id', type: 'string' }], ['x']).map(field => field.path), ['issue.id', 'vars.x']);
  });
});
