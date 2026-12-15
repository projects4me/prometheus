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
        assert.deepEqual(readResult(null), { steps: [], path: [], validationErrors: [] });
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
