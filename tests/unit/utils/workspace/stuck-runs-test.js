import { module, test } from 'qunit';
import { buildStuckRequest, anyOfIds } from 'prometheus/utils/workspace/stuck-runs';

module('Unit | Utility | workspace/stuck-runs', function () {
    test('the request asks for the reason of the view, oldest first', function (assert) {
        let request = buildStuckRequest('7', { view: 'overdue', page: 2 });
        assert.strictEqual(request.query, '((Runattention.workspaceId : 7) AND (Runattention.reason : overdue))');
        assert.strictEqual(request.sort, 'Runattention.since');
        assert.strictEqual(request.order, 'ASC');
        assert.strictEqual(request.page, 2);
    });

    test('an unknown view falls back to failed and a bad page to 1', function (assert) {
        let request = buildStuckRequest('7', { view: 'x', page: 'y' });
        assert.ok(request.query.endsWith('(Runattention.reason : failed))'));
        assert.strictEqual(request.page, 1);
    });

    test('anyOfIds joins the distinct ids and is null without ids', function (assert) {
        assert.strictEqual(anyOfIds('Workflow', [1, '1', null, 2]).query, '((Workflow.id : 1) OR (Workflow.id : 2))');
        assert.strictEqual(anyOfIds('Workflow', [null]), null);
    });
});
