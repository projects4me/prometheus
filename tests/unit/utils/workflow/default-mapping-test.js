import { module, test } from 'qunit';
import { defaultsFor, fillEmpty, mappingSource } from 'prometheus/utils/workflow/default-mapping';

module('Unit | Utility | workflow default mapping', function () {
    const priority = { expr: { fn: 'map', args: [] } };
    const connectors = [
        {
            key: 'jira',
            version: '1',
            triggers: [
                { eventType: 'issue.created', defaultMappings: { create_issue: { subject: '{{event.issue.fields.summary}}', description: '{{event.issue.fields.description}}', priority } } },
                { eventType: 'issue.deleted', defaultMappings: {} },
            ],
            operations: [{ name: 'issue.create', defaultInputs: { issue: { title: '{{issue.subject}}' } } }],
        },
    ];
    const connections = [{ name: 'jira-main', connectorKey: 'jira', connectorVersion: '1' }];
    const hook = (eventType) => ({ category: 'trigger', kind: 'inbound_webhook', config: { connection: 'jira-main', eventType } });

    test('mappingSource gives no record type for schedule and called triggers', function (assert) {
        let nodes = [{ category: 'trigger', kind: 'schedule', config: {} }, { category: 'trigger', kind: 'called', config: {} }];
        assert.strictEqual(mappingSource(nodes, connections, connectors, 'Issue').recordType, '');
        assert.strictEqual(mappingSource([...nodes, { category: 'trigger', kind: 'issue.created', config: {} }], connections, connectors, 'Issue').recordType, 'issue');
    });

    test('mappingSource reads the picked event of the webhook trigger', function (assert) {
        let source = mappingSource([hook('issue.created')], connections, connectors, 'Issue');
        assert.deepEqual(Object.keys(source.mappings), ['create_issue']);
        assert.strictEqual(source.recordType, '', 'no event trigger, no record type');
        assert.deepEqual(mappingSource([hook('issue.deleted')], connections, connectors).mappings, {});
        assert.deepEqual(mappingSource([], connections, connectors).mappings, {});
    });

    test('mappingSource gives the record type of an event trigger', function (assert) {
        let source = mappingSource([{ category: 'trigger', kind: 'issue.created', config: {} }], connections, connectors, 'Issue');
        assert.strictEqual(source.recordType, 'issue');
    });

    test('defaultsFor a native step and a connector action', function (assert) {
        let source = mappingSource([hook('issue.created')], connections, connectors);
        assert.strictEqual(defaultsFor(source, 'create_issue').subject, '{{event.issue.fields.summary}}');
        assert.deepEqual(defaultsFor(source, 'notify'), {});
        let events = { mappings: {}, recordType: 'issue' };
        let config = { connection: 'jira-main', operation: 'issue.create' };
        assert.deepEqual(defaultsFor(events, 'connector_action', config, connections, connectors), { inputs: { title: '{{issue.subject}}' } });
        assert.deepEqual(defaultsFor(events, 'connector_action', { connection: 'jira-main' }, connections, connectors), {});
        assert.deepEqual(defaultsFor({ mappings: {}, recordType: 'milestone' }, 'connector_action', config, connections, connectors), {});
    });

    test('fillEmpty keeps what is set and counts what it filled', function (assert) {
        let defaults = { subject: 'S', description: 'D', priority };
        let { config, count } = fillEmpty({ subject: 'mine', description: '  ' }, defaults);
        assert.strictEqual(config.subject, 'mine');
        assert.strictEqual(config.description, 'D');
        assert.strictEqual(config.priority, priority, 'an expression tree is stored as it is');
        assert.strictEqual(count, 2);
    });

    test('fillEmpty fills inputs one by one', function (assert) {
        let { config, count } = fillEmpty({ inputs: { a: 'x' } }, { inputs: { a: 'D', b: 'E' } });
        assert.deepEqual(config.inputs, { a: 'x', b: 'E' });
        assert.strictEqual(count, 1);
        assert.strictEqual(fillEmpty({}, {}).count, 0);
    });
});
