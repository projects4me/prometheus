/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * The doccontent model, the rendered content of a doc. The Yjs state is left out because the UI never reads it
 *
 * @class Doccontent
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class DoccontentModel extends Model {

    /**
     * @property docId
     * @for Doccontent
     * @public
     */
    @attr('string') docId;

    /**
     * @property projectId
     * @for Doccontent
     * @public
     */
    @attr('string') projectId;

    /**
     * @property html
     * @for Doccontent
     * @public
     */
    @attr('string') html;

    /**
     * @property plainText
     * @for Doccontent
     * @public
     */
    @attr('string') plainText;

    /**
     * @property byteSize
     * @for Doccontent
     * @public
     */
    @attr('number') byteSize;

    /**
     * @property createdUser
     * @for Doccontent
     * @public
     */
    @attr('string') createdUser;

    /**
     * @property createdUserName
     * @for Doccontent
     * @public
     */
    @attr('string') createdUserName;

    /**
     * @property modifiedUser
     * @for Doccontent
     * @public
     */
    @attr('string') modifiedUser;

    /**
     * @property modifiedUserName
     * @for Doccontent
     * @public
     */
    @attr('string') modifiedUserName;

    /**
     * @property dateCreated
     * @for Doccontent
     * @public
     */
    @attr('string') dateCreated;

    /**
     * @property dateModified
     * @for Doccontent
     * @public
     */
    @attr('string') dateModified;

    /**
     * The user who created the content
     *
     * @property createdBy
     * @type Prometheus.Models.User
     * @for Doccontent
     * @public
     */
    @belongsTo('user', { async: true, inverse: null }) createdBy;

    /**
     * The user who last modified the content
     *
     * @property modifiedBy
     * @type Prometheus.Models.User
     * @for Doccontent
     * @public
     */
    @belongsTo('user', { async: true, inverse: null }) modifiedBy;
}
