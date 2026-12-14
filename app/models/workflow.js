/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * The workflow model, an automation of triggers, conditions, actors and actions. Its graph is kept in the
 * workflownode and workflowedge models.
 *
 * @class Workflow
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class WorkflowModel extends Model {

    /**
     * @property name
     * @for Workflow
     * @public
     */
    @attr('string') name;

    /**
     * @property description
     * @for Workflow
     * @public
     */
    @attr('string') description;

    /**
     * Draft, Active or Disabled
     *
     * @property status
     * @for Workflow
     * @public
     */
    @attr('string', { defaultValue: 'Draft' }) status;

    /**
     * `business` or `integration_flow`; chosen on create and read-only afterwards
     *
     * @property kind
     * @type String
     * @for Workflow
     * @public
     */
    @attr('string', { defaultValue: 'business' }) kind;

    /**
     * Whether changes made by other workflow runs may start this workflow
     *
     * @property allowWorkflowTriggers
     * @type Boolean
     * @for Workflow
     * @public
     */
    @attr('boolean', { defaultValue: false }) allowWorkflowTriggers;

    /**
     * How many times the workflow may start itself again within one chain of runs
     *
     * @property selfTriggerLimit
     * @type Number
     * @for Workflow
     * @public
     */
    @attr('number', { defaultValue: 0 }) selfTriggerLimit;

    /**
     * The ids of the projects the workflow runs in, as JSON text; empty means every project
     *
     * @property scope
     * @for Workflow
     * @public
     */
    @attr('string') scope;

    /**
     * How many times the workflow was activated, written by Gaia
     *
     * @property version
     * @for Workflow
     * @public
     */
    @attr('number') version;

    /**
     * @property ownerId
     * @for Workflow
     * @public
     */
    @attr('string') ownerId;

    /**
     * @property dateCreated
     * @for Workflow
     * @public
     */
    @attr('string') dateCreated;

    /**
     * @property dateModified
     * @for Workflow
     * @public
     */
    @attr('string') dateModified;

    /**
     * Id of the workspace the workflow belongs to, empty when it belongs to none
     *
     * @property workspaceId
     * @type String
     * @for Workflow
     */
    @attr('string') workspaceId;

    /**
     * The workspace the workflow belongs to
     *
     * @property workspace
     * @type Workspace
     * @for Workflow
     */
    @belongsTo('workspace', { async: true, inverse: null }) workspace;
}
