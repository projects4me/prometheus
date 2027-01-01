import { module, test } from 'qunit';
import {
  customFieldKey,
  customFieldRequests,
  schemaLeaves,
  webhookFields,
} from 'prometheus/utils/workflow/webhook-fields';

module('Unit | Utility | workflow webhook fields', function () {
  const connectors = [
    {
      key: 'jira',
      version: '1',
      triggers: [
        {
          eventType: 'issue.created',
          payloadSchema: {
            type: 'object',
            properties: {
              issue: {
                type: 'object',
                properties: {
                  key: { type: 'string' },
                  fields: {
                    type: 'object',
                    properties: {
                      summary: { type: 'string' },
                      labels: { type: 'array' },
                    },
                  },
                },
              },
              meta: { type: 'object' },
            },
          },
        },
      ],
    },
  ];
  const connections = [
    { name: 'Jira', connectorKey: 'jira', connectorVersion: 1 },
  ];
  const trigger = (config) => [
    { category: 'trigger', kind: 'inbound_webhook', config },
  ];

  test('flattens a schema into leaves', function (assert) {
    assert.deepEqual(
      schemaLeaves(connectors[0].triggers[0].payloadSchema, 'event').map(
        (f) => f.path,
      ),
      [
        'event.issue.key',
        'event.issue.fields.summary',
        'event.issue.fields.labels',
        'event.meta',
      ],
    );
    assert.deepEqual(
      schemaLeaves(
        { properties: { type: { type: 'string', 'x-options': { operation: 'issue.create', field: 'issuetype' } } } },
        'event',
      ),
      [{ path: 'event.type', type: 'string', options: { operation: 'issue.create', field: 'issuetype' } }],
      'the remote choices marker is kept on the leaf',
    );
    assert.deepEqual(schemaLeaves({}, 'event'), [
      { path: 'event', type: 'any' },
    ]);
    assert.deepEqual(
      schemaLeaves(
        { properties: { 'a.b': { type: 'string' }, ok: { type: 'string' } } },
        'event',
      ).map((f) => f.path),
      ['event.ok'],
    );
  });

  test('offers the run inputs and the picked event payload', function (assert) {
    let paths = webhookFields(
      trigger({ connection: 'Jira', eventType: 'issue.created' }),
      connections,
      connectors,
    ).map((f) => f.path);
    assert.deepEqual(paths, [
      'eventType',
      'connection',
      'deliveryId',
      'event.issue.key',
      'event.issue.fields.summary',
      'event.issue.fields.labels',
      'event.meta',
    ]);
    assert.deepEqual(
      webhookFields(
        trigger({ connection: 'Jira', eventType: '' }),
        connections,
        connectors,
      ).map((f) => f.path),
      ['eventType', 'connection', 'deliveryId'],
    );
    let twice = [
      ...trigger({ connection: 'Jira', eventType: 'issue.created' }),
      ...trigger({ connection: 'Jira', eventType: 'issue.created' }),
    ];
    assert.strictEqual(webhookFields(twice, connections, connectors).length, 7);
    assert.deepEqual(
      webhookFields(
        [{ category: 'trigger', kind: 'issue.created' }],
        connections,
        connectors,
      ),
      [],
    );
  });

  test('offers the connection custom fields under event. with their title, after the schema fields, without repeats', function (assert) {
    let nodes = trigger({ connection: 'Jira', eventType: 'issue.created' });
    let listed = {
      [customFieldKey('7', 'issue.created')]: [
        {
          path: 'issue.fields.customfield_10042.value',
          title: 'Application',
          type: 'string',
        },
        { path: 'issue.key', title: 'Key again', type: 'string' },
        { path: 'issue.fields.customfield_10042.value', title: 'Twice' },
      ],
    };
    let fields = webhookFields(
      nodes,
      [{ id: '7', name: 'Jira', connectorKey: 'jira', connectorVersion: 1 }],
      connectors,
      listed,
    );
    let paths = fields.map((f) => f.path);
    assert.strictEqual(paths.filter((p) => p === 'event.issue.key').length, 1);
    assert.deepEqual(paths.slice(-1), ['event.issue.fields.customfield_10042.value']);
    assert.deepEqual(fields.at(-1), {
      path: 'event.issue.fields.customfield_10042.value',
      type: 'string',
      title: 'Application',
    });
    assert.strictEqual(fields.length, 8);
    assert.strictEqual(
      webhookFields(nodes, [{ id: '7', name: 'Jira', connectorKey: 'jira', connectorVersion: 1 }], connectors, {}).length,
      7,
      'no list loaded leaves the static fields',
    );
  });

  test('asks for one custom field list per connection and event type of a connector that lists them', function (assert) {
    let connection = { id: '7', name: 'Jira', connectorKey: 'jira', connectorVersion: 1 };
    let nodes = [
      ...trigger({ connection: 'Jira', eventType: 'issue.created' }),
      ...trigger({ connection: 'Jira', eventType: 'issue.created' }),
    ];
    assert.deepEqual(customFieldRequests(nodes, [connection], connectors), []);
    let listing = [{ ...connectors[0], customFields: true }];
    let requests = customFieldRequests(nodes, [connection], listing);
    assert.strictEqual(requests.length, 1);
    assert.strictEqual(requests[0].key, customFieldKey('7', 'issue.created'));
    assert.deepEqual(
      customFieldRequests(trigger({ connection: 'Jira', eventType: '' }), [connection], listing),
      [],
    );
  });
});
