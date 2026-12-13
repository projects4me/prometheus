/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * A server that provides tools to agents: Claude Code built-ins, an MCP server or an OpenAPI service.
 *
 * @class Toolserver
 * @namespace Prometheus.Model
 * @extends DS.Model
 */
export default class ToolserverModel extends Model {
    @attr('string') name;
    @attr('string') kind;
    @attr('string') location;
    @attr('string') endpoint;
    @attr('string') transport;
    @attr('string') command;
    @attr('string') spec;
    @attr('string') description;
    @attr('string') schemaRefreshedAt;
    @attr('string') refreshError;
    @attr('boolean') refresh;
    @attr('string') dateCreated;
    @attr('string') dateModified;

    /**
     * Id of the workspace the toolserver belongs to, empty when it belongs to none
     *
     * @property workspaceId
     * @type String
     * @for Toolserver
     */
    @attr('string') workspaceId;

    /**
     * The workspace the toolserver belongs to
     *
     * @property workspace
     * @type Workspace
     * @for Toolserver
     */
    @belongsTo('workspace', { async: true, inverse: null }) workspace;
}
