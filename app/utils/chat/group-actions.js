/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Drops a record that was never saved, so a retry starts clean
 *
 * @method discard
 * @param {Object} record
 * @private
 */
function discard(record) {
    if (record.isNew) {
        record.unloadRecord();
    }
}

/**
 * Adds people to a group: one converser each. When one fails, the ones added before it are removed again, so the
 * group is as it was and the user can retry.
 *
 * @method addMembers
 * @param {Object} store The Ember Data store
 * @param {Prometheus.Models.Chatroom} room
 * @param {Object[]} users The users to add
 * @returns {Promise<Object[]>} The conversers saved
 */
export async function addMembers(store, room, users) {
    let saved = [];
    try {
        for (let user of users) {
            let converser = store.createRecord('converser', { chatRoomId: room.id, userId: user.id });
            try {
                await converser.save();
            } catch (error) {
                discard(converser);
                throw error;
            }
            saved.push(converser);
        }
    } catch (error) {
        await Promise.allSettled(saved.map((converser) => converser.destroyRecord()));
        throw error;
    }
    let members = await room.conversers;
    users.forEach((user) => members.push(user));
    return saved;
}

/**
 * Removes your own converser row from a group
 *
 * @method leaveGroup
 * @param {Object} store The Ember Data store
 * @param {Prometheus.Models.Chatroom} room
 * @param {String} userId The current user
 * @returns {Promise}
 */
export async function leaveGroup(store, room, userId) {
    let rows = await store.query('converser', {
        query: `((Converser.chatRoomId : ${room.id}) AND (Converser.userId : ${userId}))`,
        limit: 1
    });
    // the query holds both conditions, so the first row is your own
    let own = rows.slice()[0];
    if (!own) {
        throw new Error('You are not a member of this group');
    }
    await own.destroyRecord();
}

/**
 * Saves changes to attributes of a chat room; a failed save puts the attributes back
 *
 * @method saveRoom
 * @param {Prometheus.Models.Chatroom} room
 * @param {Object} changes
 * @returns {Promise}
 */
export async function saveRoom(room, changes) {
    room.setProperties(changes);
    try {
        await room.save();
    } catch (error) {
        room.rollbackAttributes();
        throw error;
    }
}
