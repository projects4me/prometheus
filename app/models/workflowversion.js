/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * The workflowversion model, an immutable snapshot of a workflow's graph, written by publishing the workflow
 *
 * @class Workflowversion
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class WorkflowversionModel extends Model {

    /**
     * @property workflowId
     * @for Workflowversion
     * @public
     */
    @attr('string') workflowId;

    /**
     * The version number, counted per workflow
     *
     * @property number
     * @for Workflowversion
     * @public
     */
    @attr('number') number;

    /**
     * The snapshot, { nodes: [...], edges: [...] }
     *
     * @property graph
     * @for Workflowversion
     * @public
     */
    @attr('json') graph;

    /**
     * @property graphHash
     * @for Workflowversion
     * @public
     */
    @attr('string') graphHash;

    /**
     * @property publishedBy
     * @for Workflowversion
     * @public
     */
    @attr('string') publishedBy;

    /**
     * @property publishedAt
     * @for Workflowversion
     * @public
     */
    @attr('string') publishedAt;

    /**
     * Sent only on a publish the person confirmed after the load warning; Gaia reads it and does not store it
     *
     * @property confirmLoad
     * @for Workflowversion
     * @public
     */
    @attr('boolean') confirmLoad;
}
