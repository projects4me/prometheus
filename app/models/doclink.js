/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * A typed link from one doc to another, possibly in another project (Gaia Docs D-018). Gaia sets `projectId` and
 * `targetProjectId` from the two docs; the type and the docs cannot change after the link is made.
 *
 * @class Doclink
 * @namespace Prometheus.Models
 * @extends Model
 */
export default class DoclinkModel extends Model {
    /**
     * The kind of link: `references` or `relates`
     *
     * @property type
     * @type String
     * @for Doclink
     * @public
     */
    @attr('string') type;

    /**
     * The identifier of the doc the link starts from
     *
     * @property sourceDocId
     * @type String
     * @for Doclink
     * @public
     */
    @attr('string') sourceDocId;

    /**
     * The identifier of the doc the link points to
     *
     * @property targetDocId
     * @type String
     * @for Doclink
     * @public
     */
    @attr('string') targetDocId;

    /**
     * The identifier of the project of the source doc
     *
     * @property projectId
     * @type String
     * @for Doclink
     * @public
     */
    @attr('string') projectId;

    /**
     * The identifier of the project of the target doc
     *
     * @property targetProjectId
     * @type String
     * @for Doclink
     * @public
     */
    @attr('string') targetProjectId;

    /**
     * @property dateCreated
     * @type String
     * @for Doclink
     * @public
     */
    @attr('string') dateCreated;

    /**
     * @property createdUserName
     * @type String
     * @for Doclink
     * @public
     */
    @attr('string') createdUserName;

    /**
     * The doc the link starts from
     *
     * @property sourceDoc
     * @type Doc
     * @for Doclink
     * @public
     */
    @belongsTo('doc', { async: true, inverse: null }) sourceDoc;

    /**
     * The doc the link points to
     *
     * @property targetDoc
     * @type Doc
     * @for Doclink
     * @public
     */
    @belongsTo('doc', { async: true, inverse: null }) targetDoc;

    /**
     * The project of the source doc
     *
     * @property project
     * @type Project
     * @for Doclink
     * @public
     */
    @belongsTo('project', { async: true, inverse: null }) project;

    /**
     * The project of the target doc
     *
     * @property targetProject
     * @type Project
     * @for Doclink
     * @public
     */
    @belongsTo('project', { async: true, inverse: null }) targetProject;
}
