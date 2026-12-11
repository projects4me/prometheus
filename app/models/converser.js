/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Model, { attr, belongsTo } from '@ember-data/model';

/**
 * The Converser model
 *
 * @class Converser
 * @namespace Prometheus.Models
 * @extends DS.Model
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class ConverserModel extends Model {

    /**
     * The identifier of the user who is involved in this chat
     *
     * @property userId
     * @type String
     * @for Converser
     * @private
     */
    @attr('string') userId;

    /**
     * The identifier of the chatroom to whom this user belongs
     * to
     *
     * @property chatRoomId
     * @type String
     * @for Converser
     * @private
     */
    @attr('string') chatRoomId;

    /**
     * The chatroom the converser is associated with
     *
     * @property chatroom
     * @type ChatRoomModel
     * @for Converser
     * @private
     */
    @belongsTo('chatroom', { async: true, inverse: null }) chatroom;

    /**
     * The user who is in the chat room
     *
     * @property user
     * @type UserModel
     * @for Converser
     * @private
     */
    @belongsTo('user', { async: true, inverse: null }) user;

}
