/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * Per-project AI settings (Gaia `Projectai`): whether AI (Clio) is enabled for the project,
 * the acting agent, and the optional hourly request and monthly USD budget limits.
 *
 * @class Projectai
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class ProjectaiModel extends Model {

    /**
     * Id of the project these AI settings belong to (unique per project).
     *
     * @property projectId
     * @type String
     * @for Projectai
     */
    @attr('string') projectId;

    /**
     * Whether AI (Clio) is turned on for this project.
     *
     * @property enabled
     * @type Boolean
     * @for Projectai
     */
    @attr('boolean', { defaultValue: false }) enabled;

    /**
     * Optional model provider recorded for accounting.
     *
     * @property provider
     * @type String
     * @for Projectai
     */
    @attr('string') provider;

    /**
     * Id of the acting agent for this project's AI requests.
     *
     * @property agentId
     * @type String
     * @for Projectai
     */
    @attr('string') agentId;

    /**
     * Maximum AI requests per user per rolling hour; null means no limit.
     *
     * @property userRequestsPerHour
     * @type Number
     * @for Projectai
     */
    @attr('number') userRequestsPerHour;

    /**
     * Maximum AI requests for the project per rolling hour; null means no limit.
     *
     * @property projectRequestsPerHour
     * @type Number
     * @for Projectai
     */
    @attr('number') projectRequestsPerHour;

    /**
     * Maximum AI spend per user per calendar month (UTC) in USD; null means no limit.
     *
     * @property userBudgetUsd
     * @type Number
     * @for Projectai
     */
    @attr('number') userBudgetUsd;

    /**
     * Maximum AI spend for the project per calendar month (UTC) in USD; null means no limit.
     *
     * @property projectBudgetUsd
     * @type Number
     * @for Projectai
     */
    @attr('number') projectBudgetUsd;

    /**
     * @property createdUser
     * @type String
     * @for Projectai
     */
    @attr('string') createdUser;

    /**
     * @property createdUserName
     * @type String
     * @for Projectai
     */
    @attr('string') createdUserName;

    /**
     * @property modifiedUser
     * @type String
     * @for Projectai
     */
    @attr('string') modifiedUser;

    /**
     * @property modifiedUserName
     * @type String
     * @for Projectai
     */
    @attr('string') modifiedUserName;

    /**
     * @property dateCreated
     * @type String
     * @for Projectai
     */
    @attr('string') dateCreated;

    /**
     * @property dateModified
     * @type String
     * @for Projectai
     */
    @attr('string') dateModified;

    /**
     * @property deleted
     * @type Boolean
     * @for Projectai
     */
    @attr('boolean', { defaultValue: false }) deleted;

    /**
     * The acting agent, included when queried with `rels: 'agent'`.
     *
     * @property agent
     * @type Prometheus.Model.Agent
     * @for Projectai
     */
    @belongsTo('agent', { async: false, inverse: null }) agent;

    /**
     * The project these AI settings belong to.
     *
     * @property project
     * @type Prometheus.Models.Project
     * @for Projectai
     */
    @belongsTo('project', { async: true, inverse: null }) project;
}
