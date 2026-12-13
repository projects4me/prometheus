/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * A skill: instructions in markdown that agents can be granted.
 *
 * @class Skill
 * @namespace Prometheus.Model
 * @extends DS.Model
 */
export default class SkillModel extends Model {
    @attr('string') name;
    @attr('string') version;
    @attr('string') description;
    @attr('string') content;
    @attr('string') dateCreated;
    @attr('string') dateModified;
    @attr('string') modifiedUserName;

    /**
     * Id of the workspace the skill belongs to, empty when it belongs to none
     *
     * @property workspaceId
     * @type String
     * @for Skill
     */
    @attr('string') workspaceId;

    /**
     * The workspace the skill belongs to
     *
     * @property workspace
     * @type Workspace
     * @for Skill
     */
    @belongsTo('workspace', { async: true, inverse: null }) workspace;
}
