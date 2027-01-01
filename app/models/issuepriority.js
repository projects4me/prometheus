/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * One of Gaia's issue priorities. Gaia owns the catalog and serves it read-only; the id is the priority's key, such as
 * `high`, the value an issue and a workflow step save.
 *
 * @class Issuepriority
 * @namespace Prometheus.Models
 * @extends DS.Model
 */
export default class IssuepriorityModel extends Model {
    /**
     * @property label
     * @type String
     * @for Issuepriority
     * @public
     */
    @attr('string') label;

    /**
     * @property sortOrder
     * @type Number
     * @for Issuepriority
     * @public
     */
    @attr('number') sortOrder;
}
