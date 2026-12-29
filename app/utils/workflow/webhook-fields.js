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
 * @return {Array} [{ path, type }]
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
    return prefix
      ? [
          {
            path: prefix,
            type: Array.isArray(schema?.type)
              ? schema.type[0]
              : (schema?.type ?? 'any'),
          },
        ]
      : [];
  }
  // names that are not plain path segments (a dot, a space) can't be addressed by a path: skip them
  return Object.entries(properties)
    .filter(([name]) => /^[A-Za-z_][\w-]*$/.test(name))
    .flatMap(([name, child]) =>
      schemaLeaves(child, prefix ? `${prefix}.${name}` : name),
    );
}

/**
 * The payload paths of the inbound webhook triggers of a graph, without repeats
 *
 * @method webhookFields
 * @param {Array} nodes the graph's nodes
 * @param {Array} connections the workspace's Integrationconnection records
 * @param {Array} connectors the connector catalog
 * @return {Array} [{ path, type }]
 * @public
 */
export function webhookFields(nodes = [], connections = [], connectors = []) {
  let triggers = nodes.filter(
    (node) => node.category === 'trigger' && node.kind === 'inbound_webhook',
  );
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
  triggers.forEach((node) => {
    let connection = connections.find(
      (entry) => entry.name === node.config?.connection,
    );
    let connector = connection ? findConnector(connectors, connection) : null;
    let trigger = (
      Array.isArray(connector?.triggers) ? connector.triggers : []
    ).find((entry) => entry.eventType === node.config?.eventType);
    if (trigger?.payloadSchema) {
      schemaLeaves(trigger.payloadSchema, 'event').forEach(add);
    }
  });
  return fields;
}
