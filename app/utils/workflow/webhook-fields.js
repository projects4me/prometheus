import { findConnector } from 'prometheus/utils/workspace/integrations';

/**
 * The payload paths an inbound webhook trigger offers to the pickers of an integration flow: the run inputs
 * Gaia sets for every webhook run, and the leaves of the picked event's payload schema under `event.`.
 *
 * @class WebhookFields
 * @namespace Prometheus.Utils.Workflow
 */

// the run inputs InboxRunStarter::launch sets besides the event itself
const RUN_INPUTS = [
  { path: 'eventType', type: 'string' },
  { path: 'connection', type: 'string' },
  { path: 'deliveryId', type: 'string' },
];

/**
 * The leaf paths of a JSON schema. Objects with properties recurse; arrays and objects without properties are
 * one leaf.
 *
 * @method schemaLeaves
 * @param {Object} schema
 * @param {String} prefix
 * @return {Array} [{ path, type, options? }] options: { operation, field } when the connector lists the field's remote choices
 * @public
 */
export function schemaLeaves(schema, prefix) {
  let properties = schema?.properties;
  let hasProperties =
    schema?.type !== 'array' &&
    properties &&
    typeof properties === 'object' &&
    Object.keys(properties).length > 0;
  if (!hasProperties) {
    if (!prefix) {
      return [];
    }
    let leaf = {
      path: prefix,
      type: Array.isArray(schema?.type)
        ? schema.type[0]
        : (schema?.type ?? 'any'),
    };
    let marker = schema?.['x-options'];
    if (marker?.operation && marker?.field) {
      leaf.options = { operation: marker.operation, field: marker.field };
    }
    return [leaf];
  }
  // names that are not plain path segments (a dot, a space) can't be addressed by a path: skip them
  return Object.entries(properties)
    .filter(([name]) => /^[A-Za-z_][\w-]*$/.test(name))
    .flatMap(([name, child]) =>
      schemaLeaves(child, prefix ? `${prefix}.${name}` : name),
    );
}

/**
 * The key a connection's custom field list is stored by
 *
 * @method customFieldKey
 * @param {String} connectionId
 * @param {String} eventType
 * @return {String}
 * @public
 */
export function customFieldKey(connectionId, eventType) {
  return JSON.stringify([String(connectionId), eventType]);
}

/**
 * The inbound webhook triggers of a graph with their connection and connector's trigger
 *
 * @method webhookTriggers
 * @param {Array} nodes
 * @param {Array} connections
 * @param {Array} connectors
 * @return {Array} [{ connection, connector, trigger, eventType }]
 * @private
 */
function webhookTriggers(nodes, connections, connectors) {
  return nodes
    .filter(
      (node) => node.category === 'trigger' && node.kind === 'inbound_webhook',
    )
    .map((node) => {
      let connection = connections.find(
        (entry) => entry.name === node.config?.connection,
      );
      let connector = connection ? findConnector(connectors, connection) : null;
      let eventType = node.config?.eventType;
      let trigger = (
        Array.isArray(connector?.triggers) ? connector.triggers : []
      ).find((entry) => entry.eventType === eventType);
      return { connection, connector, trigger, eventType };
    });
}

/**
 * The custom field lists the graph's webhook triggers ask Gaia for: one per connection and event type whose
 * connector lists custom fields
 *
 * @method customFieldRequests
 * @param {Array} nodes the graph's nodes
 * @param {Array} connections the workspace's Integrationconnection records
 * @param {Array} connectors the connector catalog
 * @return {Array} [{ key, connection, eventType }]
 * @public
 */
export function customFieldRequests(nodes = [], connections = [], connectors = []) {
  let seen = new Set();
  return webhookTriggers(nodes, connections, connectors)
    .filter(
      ({ connection, connector, trigger }) =>
        connection && connector?.customFields === true && trigger,
    )
    .map(({ connection, eventType }) => ({
      key: customFieldKey(connection.id, eventType),
      connection,
      eventType,
    }))
    .filter(({ key }) => !seen.has(key) && seen.add(key));
}

/**
 * The payload paths of the inbound webhook triggers of a graph, without repeats: the run inputs, the leaves of the
 * payload schemas, then the connection's custom fields (with their title) under `event.`
 *
 * @method webhookFields
 * @param {Array} nodes the graph's nodes
 * @param {Array} connections the workspace's Integrationconnection records
 * @param {Array} connectors the connector catalog
 * @param {Object} customFields the loaded custom fields by customFieldKey: [{ path, title, type }]
 * @return {Array} [{ path, type, title? }]
 * @public
 */
export function webhookFields(
  nodes = [],
  connections = [],
  connectors = [],
  customFields = {},
) {
  let triggers = webhookTriggers(nodes, connections, connectors);
  if (triggers.length === 0) {
    return [];
  }
  let seen = new Set();
  let fields = [];
  let add = (entry) => {
    if (!seen.has(entry.path)) {
      seen.add(entry.path);
      fields.push(entry);
    }
  };
  RUN_INPUTS.forEach(add);
  triggers.forEach(({ trigger }) => {
    if (trigger?.payloadSchema) {
      schemaLeaves(trigger.payloadSchema, 'event').forEach(add);
    }
  });
  triggers.forEach(({ connection, eventType }) => {
    let listed = connection
      ? customFields[customFieldKey(connection.id, eventType)]
      : null;
    (Array.isArray(listed) ? listed : []).forEach(({ path, title, type }) => {
      if (typeof path === 'string' && path !== '') {
        add({ path: `event.${path}`, type: type ?? 'any', title });
      }
    });
  });
  return fields;
}
