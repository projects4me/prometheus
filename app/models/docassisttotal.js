/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * The AI usage of a doc on one day and run kind, a read-only view of Gaia (docassisttotal, needs doc.get).
 * One row per project, doc, day (UTC date) and run kind. The four outcomes are disjoint. Sum rows only
 * with `utils/docs/ai-usage`: `optedOutNow` is the same on every row of a doc and must never be summed.
 *
 * @class Docassisttotal
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class DocassisttotalModel extends Model {

    /**
     * @property projectId
     * @for Docassisttotal
     * @public
     */
    @attr('string') projectId;

    /**
     * @property docId
     * @for Docassisttotal
     * @public
     */
    @attr('string') docId;

    /**
     * The UTC date, YYYY-MM-DD
     *
     * @property day
     * @for Docassisttotal
     * @public
     */
    @attr('string') day;

    /**
     * asked or proactive
     *
     * @property runKind
     * @for Docassisttotal
     * @public
     */
    @attr('string') runKind;

    /** @property runs */
    @attr('number') runs;

    /** @property rejectedRuns */
    @attr('number') rejectedRuns;

    /** @property inputTokens */
    @attr('number') inputTokens;

    /** @property outputTokens */
    @attr('number') outputTokens;

    /** @property costUsd */
    @attr('number') costUsd;

    /** @property accepted */
    @attr('number') accepted;

    /**
     * Accepted after the person changed it
     *
     * @property edited
     */
    @attr('number') edited;

    /** @property rejected */
    @attr('number') rejected;

    /** @property expired */
    @attr('number') expired;

    /**
     * Counted on the proactive row only
     *
     * @property optOuts
     */
    @attr('number') optOuts;

    /**
     * A current value, the same on every row of a doc
     *
     * @property optedOutNow
     */
    @attr('number') optedOutNow;

    @belongsTo('doc', { async: true, inverse: null }) doc;

    @belongsTo('project', { async: true, inverse: null }) project;
}
