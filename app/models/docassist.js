/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr } from '@ember-data/model';

/**
 * A request to Clio on a doc. Gaia answers a create with 202 and the result arrives in the doc live
 * as suggestions, so a docassist never carries content.
 *
 * @class Docassist
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class DocassistModel extends Model {

    /**
     * @property docId
     * @for Docassist
     * @public
     */
    @attr('string') docId;

    /**
     * @property projectId
     * @for Docassist
     * @public
     */
    @attr('string') projectId;

    /**
     * ask or review
     *
     * @property kind
     * @for Docassist
     * @public
     */
    @attr('string') kind;

    /**
     * At most 4000 characters
     *
     * @property prompt
     * @for Docassist
     * @public
     */
    @attr('string') prompt;

    /**
     * The blocks the request is about, optional
     *
     * @property blockIds
     * @type Array
     * @for Docassist
     * @public
     */
    @attr() blockIds;

    /**
     * @property requestedBy
     * @for Docassist
     * @public
     */
    @attr('string') requestedBy;

    /**
     * rejected, queued, sent, running, done, failed or stopped
     *
     * @property status
     * @for Docassist
     * @public
     */
    @attr('string') status;

    /**
     * Why the request was rejected or failed
     *
     * @property reason
     * @for Docassist
     * @public
     */
    @attr('string') reason;

    /**
     * @property dateCreated
     * @for Docassist
     * @public
     */
    @attr('string') dateCreated;

    /**
     * @property dateFinished
     * @for Docassist
     * @public
     */
    @attr('string') dateFinished;
}
