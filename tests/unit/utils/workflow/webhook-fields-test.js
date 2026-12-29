import { module, test } from 'qunit';
import {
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
});
