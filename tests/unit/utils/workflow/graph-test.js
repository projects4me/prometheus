import { module, test } from 'qunit';
import WorkflowGraph from 'prometheus/utils/workflow/graph';
import { portsOf, kindLabelKey, kindsOf, portLabelKey, supportsCompensation, supportsErrorPorts } from 'prometheus/utils/workflow/node-catalog';
import Viewport from 'prometheus/utils/workflow/viewport';
import { bounds, inputPoint, nodeHeight, outputPoint } from 'prometheus/utils/workflow/node-geometry';

module('Unit | Utility | workflow graph', function () {
  test('a switch offers its cases before its default port', function (assert) {
    assert.deepEqual(portsOf('condition', 'switch', { cases: [{ key: 'bug' }, { key: 'task' }, { key: 'bug' }] }), ['bug', 'task', 'default']);
    assert.deepEqual(portsOf('actor', 'run_agent', {}), ['done', 'needs_input', 'blocked', 'failed', 'limit']);
    assert.deepEqual(portsOf('action', 'end', {}), []);
    assert.ok(kindsOf('trigger').includes('issue.assignee.changed'));
    assert.strictEqual(kindLabelKey('issue.assignee.changed'), 'views.app.workflow.kinds.issue_assignee_changed');
  });

  test('timer steps have a done port and ask user adds timeout only with a deadline', function (assert) {
    assert.deepEqual(portsOf('timer', 'delay', {}), ['done']);
    assert.deepEqual(portsOf('timer', 'wait_until', {}), ['done']);
    assert.deepEqual(portsOf('actor', 'ask_user', {}), ['replied', 'reassigned']);
    assert.deepEqual(portsOf('actor', 'ask_user', { deadline: ' ' }), ['replied', 'reassigned']);
    assert.deepEqual(portsOf('actor', 'ask_user', { deadline: 'P2D' }), ['replied', 'reassigned', 'timeout']);
  });

  test('clearing a deadline is refused while the timeout port has an edge', function (assert) {
    let graph = new WorkflowGraph();
    let ask = graph.addNode('actor', 'ask_user', 0, 0);
    let end = graph.addNode('action', 'end', 200, 0);
    ask.config = { deadline: 'P2D' };
    assert.strictEqual(graph.refusedPort(ask, {}), undefined, 'no edge yet');
    graph.connect(ask, 'timeout', end);
    assert.strictEqual(graph.refusedPort(ask, {}), 'timeout');
    assert.strictEqual(graph.refusedPort(ask, { deadline: 'P1D' }), undefined);
  });

  test('builds the graph of saved records and reads their config', function (assert) {
    let nodes = [
      { id: '1', category: 'trigger', kind: 'issue.created', config: '{}', name: 'Start', positionX: 10, positionY: 20 },
      { id: '2', category: 'condition', kind: 'switch', config: '{"cases":[{"key":"bug"}]}', positionX: 300, positionY: 20 },
      { id: '3', category: 'action', kind: 'end', config: 'not json' }
    ];
    let edges = [
      { id: '9', fromNodeId: '1', fromPort: 'next', toNodeId: '2' },
      { id: '10', fromNodeId: '2', fromPort: 'bug', toNodeId: '404' }
    ];
    let graph = WorkflowGraph.fromRecords(nodes, edges);
    assert.strictEqual(graph.nodes.length, 3);
    assert.deepEqual(graph.nodes[1].ports, ['bug', 'default']);
    assert.deepEqual(graph.nodes[2].config, {});
    assert.strictEqual(graph.edges.length, 1, 'an edge to a missing node is left out');
    assert.strictEqual(graph.edges[0].to, graph.nodes[1]);
  });

  test('connects a port to one node and refuses edges that cannot be drawn', function (assert) {
    let graph = new WorkflowGraph();
    let trigger = graph.addNode('trigger', 'issue.created', 0, 0);
    let filter = graph.addNode('condition', 'filter', 300, 0);
    let end = graph.addNode('action', 'end', 600, 0);

    assert.ok(graph.connect(trigger, 'next', filter));
    assert.notOk(graph.connect(filter, 'pass', trigger), 'a trigger has no input');
    assert.notOk(graph.connect(filter, 'pass', filter), 'no edge to itself');
    assert.notOk(graph.connect(filter, 'nope', end), 'only the kind\'s ports');

    graph.connect(trigger, 'next', end);
    assert.strictEqual(graph.edges.length, 1, 'a port leads to one node');
    assert.strictEqual(graph.edgeFrom(trigger, 'next').to, end);
  });

  test('removing a saved node removes its edges and queues their records', function (assert) {
    let graph = WorkflowGraph.fromRecords(
      [{ id: '1', category: 'trigger', kind: 'issue.created' }, { id: '2', category: 'action', kind: 'end' }],
      [{ id: '5', fromNodeId: '1', fromPort: 'next', toNodeId: '2' }]
    );
    graph.removeNode(graph.nodes[1]);
    assert.strictEqual(graph.nodes.length, 1);
    assert.strictEqual(graph.edges.length, 0);
    assert.deepEqual(graph.removedRecords.map(record => record.id), ['5', '2']);
  });

  test('the viewport zooms around a point, fits a box and maps screen points', function (assert) {
    let viewport = new Viewport();
    viewport.zoomBy(2, 100, 100);
    assert.strictEqual(viewport.scale, 2);
    assert.deepEqual(viewport.toCanvas(100, 100), { x: 100, y: 100 }, 'the point under the cursor stays');
    viewport.zoomBy(100);
    assert.strictEqual(viewport.scale, Viewport.MAX_SCALE);

    viewport.fit({ minX: 0, minY: 0, maxX: 2000, maxY: 400 }, 1080, 600, 40);
    assert.strictEqual(viewport.scale, 0.5);
    assert.deepEqual(viewport.toCanvas(40, 200), { x: 0, y: 0 });
  });

  test('the ports sit inside the node', function (assert) {
    let node = { x: 0, y: 0, ports: ['pass', 'fail'] };
    let height = nodeHeight(node.ports.length);
    assert.ok(inputPoint(node).y < outputPoint(node, 0).y);
    assert.ok(outputPoint(node, 1).y < height);
    assert.deepEqual(bounds([node]), { minX: 0, minY: 0, maxX: 200, maxY: height });
    assert.strictEqual(bounds([]), null);
  });

  test('reports changes that are not saved yet', function (assert) {
    let graph = WorkflowGraph.fromRecords([
      { id: '1', category: 'trigger', kind: 'issue.created', config: '{}', name: 'Start', positionX: 10, positionY: 20 }
    ], []);
    assert.false(graph.hasUnsavedChanges, 'a loaded graph is saved');
    graph.nodes[0].name = 'Renamed';
    assert.true(graph.hasUnsavedChanges, 'an edited node');
    graph.nodes[0].name = 'Start';
    assert.false(graph.hasUnsavedChanges);
    graph.addNode('action', 'end', 1, 1);
    assert.true(graph.hasUnsavedChanges, 'a new node');
    graph.removeNode(graph.nodes[1]);
    assert.false(graph.hasUnsavedChanges);
    graph.removeNode(graph.nodes[0]);
    assert.true(graph.hasUnsavedChanges, 'a removed saved node');
  });
});

module('Unit | Utility | workflow flow steps', function () {
  test('split has one out port and join has done', function (assert) {
    assert.deepEqual(portsOf('flow', 'parallel_split', {}), ['out']);
    assert.deepEqual(portsOf('flow', 'join', {}), ['done']);
    assert.deepEqual(kindsOf('flow'), ['parallel_split', 'join', 'sub_process', 'loop_over']);
  });

  test('a split port takes several edges, once per step', function (assert) {
    let graph = new WorkflowGraph();
    let split = graph.addNode('flow', 'parallel_split', 0, 0);
    let a = graph.addNode('action', 'end', 200, 0);
    let b = graph.addNode('action', 'end', 200, 100);
    assert.ok(graph.connect(split, 'out', a));
    assert.ok(graph.connect(split, 'out', b));
    assert.strictEqual(graph.edges.length, 2);
    assert.strictEqual(graph.connect(split, 'out', a), null, 'a second edge to the same step is refused');
    assert.strictEqual(graph.edges.length, 2);
  });

  test('other ports still lead to one node', function (assert) {
    let graph = new WorkflowGraph();
    let join = graph.addNode('flow', 'join', 0, 0);
    let a = graph.addNode('action', 'end', 200, 0);
    let b = graph.addNode('action', 'end', 200, 100);
    graph.connect(join, 'done', a);
    graph.connect(join, 'done', b);
    assert.strictEqual(graph.edges.length, 1);
    assert.strictEqual(graph.edges[0].to, b);
  });
});

module('Unit | Utility | workflow error ports and undo', function () {
  test('only actor and action steps that do work offer error ports; only actions offer undo', function (assert) {
    assert.true(supportsErrorPorts('actor', 'run_agent'));
    assert.true(supportsErrorPorts('action', 'notify'));
    assert.false(supportsErrorPorts('action', 'end'));
    assert.false(supportsErrorPorts('condition', 'filter'));
    assert.false(supportsErrorPorts('timer', 'delay'));
    assert.true(supportsCompensation('action', 'assign'));
    assert.false(supportsCompensation('actor', 'run_agent'));
  });

  test('a step draws its added error ports in catalog order, then compensate, after its own ports', function (assert) {
    let graph = new WorkflowGraph();
    let node = graph.addNode('action', 'notify', 0, 0);
    graph.updateNode(node, '', {}, ['compensate', 'error:timeout', 'error']);
    assert.deepEqual(node.ports, ['next', 'error', 'error:timeout', 'compensate']);
  });

  test('error ports with an edge are shown on load', function (assert) {
    let nodes = [
      { id: '1', category: 'action', kind: 'notify', config: '{}' },
      { id: '2', category: 'action', kind: 'end', config: '{}' }
    ];
    let edges = [{ id: '9', fromNodeId: '1', fromPort: 'error:non_retryable', toNodeId: '2' }];
    let graph = WorkflowGraph.fromRecords(nodes, edges);
    assert.deepEqual(graph.nodes[0].ports, ['next', 'error:non_retryable']);
    assert.strictEqual(graph.edges.length, 1);
  });

  test('removing a port that has an edge is refused, so no edge is dropped silently', function (assert) {
    let graph = new WorkflowGraph();
    let node = graph.addNode('action', 'notify', 0, 0);
    let end = graph.addNode('action', 'end', 200, 0);
    graph.updateNode(node, '', {}, ['error', 'compensate']);
    graph.connect(node, 'error', end);
    assert.strictEqual(graph.refusedPort(node, {}, ['compensate']), 'error');
    assert.strictEqual(graph.refusedPort(node, {}, ['error']), undefined, 'an unconnected port can go');
    graph.updateNode(node, '', {}, ['error']);
    assert.strictEqual(graph.edges.length, 1);
    graph.updateNode(node, '', {}, []);
    assert.strictEqual(graph.edges.length, 0, 'the edge goes when the port is removed');
  });

  test('labels exist for the optional ports only', function (assert) {
    assert.strictEqual(portLabelKey('error:retryable'), 'views.app.workflow.ports.error_retryable');
    assert.strictEqual(portLabelKey('compensate'), 'views.app.workflow.ports.compensate');
    assert.strictEqual(portLabelKey('done'), undefined);
  });
});
