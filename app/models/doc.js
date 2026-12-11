/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * The doc model, a project scoped document of the Docs module
 *
 * @class Doc
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class DocModel extends Model {

    /**
     * @property title
     * @for Doc
     * @public
     */
    @attr('string') title;

    /**
     * @property projectId
     * @for Doc
     * @public
     */
    @attr('string') projectId;

    /**
     * @property ownerId
     * @for Doc
     * @public
     */
    @attr('string') ownerId;

    /**
     * @property locked
     * @for Doc
     * @public
     */
    @attr('boolean') locked;

    /**
     * How far Clio may act on the doc: `off`, `asked` (default), `mine` or `everywhere`.
     *
     * @property aiMode
     * @for Doc
     * @public
     */
    @attr('string') aiMode;

    /**
     * @property createdUser
     * @for Doc
     * @public
     */
    @attr('string') createdUser;

    /**
     * @property createdUserName
     * @for Doc
     * @public
     */
    @attr('string') createdUserName;

    /**
     * @property modifiedUser
     * @for Doc
     * @public
     */
    @attr('string') modifiedUser;

    /**
     * @property modifiedUserName
     * @for Doc
     * @public
     */
    @attr('string') modifiedUserName;

    /**
     * @property dateCreated
     * @for Doc
     * @public
     */
    @attr('string') dateCreated;

    /**
     * @property dateModified
     * @for Doc
     * @public
     */
    @attr('string') dateModified;

    /**
     * The user who created the doc
     *
     * @property createdBy
     * @type Prometheus.Models.User
     * @for Doc
     * @public
     */
    @belongsTo('user', { async: true, inverse: null }) createdBy;

    /**
     * The user who last modified the doc
     *
     * @property modifiedBy
     * @type Prometheus.Models.User
     * @for Doc
     * @public
     */
    @belongsTo('user', { async: true, inverse: null }) modifiedBy;
}
