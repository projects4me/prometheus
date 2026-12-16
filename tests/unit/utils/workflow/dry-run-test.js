import { module, test } from 'qunit';
import { readResult, waitingSteps } from 'prometheus/utils/workflow/dry-run';

module('Unit | Utility | workflow/dry-run', function () {
    test('readResult reads the JSON text, branches and the recorded change', function (assert) {
        let result = readResult(JSON.stringify({
            path: [1, 2],
            validationErrors: ['A step has no name'],
            steps: [
                { sequence: 1, nodeId: 1, tokenId: 'a', kind: 'issue.created', status: 'completed', port: 'next' },
                { sequence: 2, nodeId: 2, tokenId: 'b', kind: 'set_field', status: 'completed', effect: { type: 'preview', change: { changes: { status: { from: 'new', to: 'done' } } } } }
            ]
        }));
        assert.deepEqual(result.path, ['1', '2']);
        assert.deepEqual(result.validationErrors, ['A step has no name']);
        assert.deepEqual(result.steps.map(step => step.branch), [1, 2]);
        assert.deepEqual(result.steps[1].changes, [{ field: 'status', from: 'new', to: 'done' }]);
    });

    test('readResult tolerates an empty result', function (assert) {
        assert.deepEqual(readResult(null), { steps: [], path: [], validationErrors: [], egress: null, reportsEgress: false, cost: null });
    });

    test('readResult reads a connector request, the egress and the costs', function (assert) {
        let result = readResult({
            steps: [{
                sequence: 1, nodeId: 1, kind: 'connector', status: 'completed',
                effect: { connector: 'slack', operation: 'post', request: { method: 'POST', url: 'https://x.test', body: { a: 1 } } },
                cost: { durationMs: 4, dbWrites: 0, externalCalls: 1, payloadBytes: 9 }
            }],
            egress: [{ stepId: 1, connector: 'slack', operation: 'post', fields: [{ path: 'body.a', value: 1 }] }],
            cost: { durationMs: 4, dbWrites: 0, externalCalls: 1, payloadBytes: 9 }
        });
        assert.strictEqual(result.steps[0].request.url, 'https://x.test');
        assert.strictEqual(result.steps[0].effectText, null);
        assert.deepEqual(result.steps[0].cost, { durationMs: 4, dbWrites: 0, externalCalls: 1, payloadBytes: 9 });
        assert.deepEqual(result.egress[0].fields, [{ path: 'body.a', value: '1' }]);
        assert.strictEqual(result.cost.externalCalls, 1);
    });

    test('readResult reads an old result without egress or costs', function (assert) {
        let result = readResult({ steps: [{ sequence: 1, nodeId: 1, kind: 'set_field', status: 'completed', durationMs: 3 }] });
        assert.strictEqual(result.egress, null);
        assert.strictEqual(result.cost, null);
        assert.strictEqual(result.steps[0].cost, null);
        assert.strictEqual(result.steps[0].request, null);
    });

    test('waitingSteps lists saved actors and timers with their ports', function (assert) {
        let graph = {
            nodes: [
                { category: 'trigger', kind: 'issue.created', record: { id: 1 }, ports: ['next'] },
                { category: 'actor', kind: 'ask_user', name: 'Approve', record: { id: 2 }, ports: ['approved', 'rejected'] },
                { category: 'timer', kind: 'wait_until', record: null, ports: ['done'] }
            ]
        };
        assert.deepEqual(waitingSteps(graph), [{ id: '2', name: 'Approve', kind: 'ask_user', ports: ['approved', 'rejected'] }]);
    });
});
