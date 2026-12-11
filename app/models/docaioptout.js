/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * A person's opt-out from Clio's unprompted suggestions on one doc. While the row exists Gaia refuses
 * proactive runs triggered by that person's edits. There is one active row per doc and user, no update,
 * and only that user may delete it.
 *
 * @class Docaioptout
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class DocaioptoutModel extends Model {

    /**
     * @property docId
     * @for Docaioptout
     * @public
     */
    @attr('string') docId;

    /**
     * @property projectId
     * @for Docaioptout
     * @public
     */
    @attr('string') projectId;

    /**
     * @property userId
     * @for Docaioptout
     * @public
     */
    @attr('string') userId;

    /**
     * @property dateCreated
     * @for Docaioptout
     * @public
     */
    @attr('string') dateCreated;

    /**
     * The doc the person opted out on
     *
     * @property doc
     * @type Prometheus.Models.Doc
     * @for Docaioptout
     * @public
     */
    @belongsTo('doc', { async: true, inverse: null }) doc;
}
