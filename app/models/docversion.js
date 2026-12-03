/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * A saved version of a doc. Read-only in the UI. A list never returns the html, only a get by id does.
 *
 * @class Docversion
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class DocversionModel extends Model {

    /**
     * @property docId
     * @for Docversion
     * @public
     */
    @attr('string') docId;

    /**
     * One of auto, named, checkpoint or restore
     *
     * @property kind
     * @for Docversion
     * @public
     */
    @attr('string') kind;

    /**
     * @property name
     * @for Docversion
     * @public
     */
    @attr('string') name;

    /**
     * @property byteSize
     * @for Docversion
     * @public
     */
    @attr('number') byteSize;

    /**
     * @property schemaVersion
     * @for Docversion
     * @public
     */
    @attr('number') schemaVersion;

    /**
     * The version this one was restored from, for kind restore
     *
     * @property restoredFromId
     * @for Docversion
     * @public
     */
    @attr('string') restoredFromId;

    /**
     * Only present on a get by id
     *
     * @property html
     * @for Docversion
     * @public
     */
    @attr('string') html;

    /**
     * @property createdUser
     * @for Docversion
     * @public
     */
    @attr('string') createdUser;

    /**
     * @property createdUserName
     * @for Docversion
     * @public
     */
    @attr('string') createdUserName;

    /**
     * @property dateCreated
     * @for Docversion
     * @public
     */
    @attr('string') dateCreated;

    /**
     * The user who created the version
     *
     * @property createdBy
     * @type Prometheus.Models.User
     * @for Docversion
     * @public
     */
    @belongsTo('user', { async: true, inverse: null }) createdBy;
}
