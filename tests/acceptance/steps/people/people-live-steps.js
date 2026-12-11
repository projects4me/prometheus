import { settled } from '@ember/test-helpers';
import steps from '../steps';
import { buildDomainEvent, emitDomainEvent } from '../../../helpers/hermes-fake';

function roomNamed(name) {
    return server.schema.chatrooms.all().models.find(room => {
        if (room.roomType === 'group') return room.subject === name;
        return server.schema.users.find(room.directUserId)?.name === name;
    });
}

async function deliver(owner, ctx, eventName, resourceType, resourceId, changes) {
    emitDomainEvent(owner, buildDomainEvent({
        eventName,
        projectId: `user:${ctx.get('currentUser').id}`,
        resourceType,
        resourceId,
        changes
    }));
    await settled();
}

export const when = function () {
    return [
        {
            "Gaia creates the people group $name and sends chatroom.created": (assert, ctx) => async function (name) {
                let projectId = ctx.get('currentProject').id;
                let room = server.create('chatroom', { roomType: 'group', subject: name, projectId, dateModified: '2026-11-30 10:00:00' });
                await deliver(this.owner, ctx, 'chatroom.created', 'chatroom', room.id, { subject: name, roomType: 'group', projectId });
                assert.ok(true, `${name} created`);
            }
        },
        {
            "Gaia sends chatroom.created for a group of another project": (assert, ctx) => async function () {
                await deliver(this.owner, ctx, 'chatroom.created', 'chatroom', '99999', { subject: 'Elsewhere', roomType: 'group', projectId: '99999' });
                assert.ok(true, 'event sent');
            }
        },
        {
            "Gaia renames the people group $name to $newName and sends chatroom.updated": (assert, ctx) => async function (name, newName) {
                let room = roomNamed(name);
                room.update({ subject: newName });
                await deliver(this.owner, ctx, 'chatroom.updated', 'chatroom', room.id, { subject: newName });
                assert.ok(true, 'renamed');
            }
        },
        {
            "A message $text arrives in the people thread $name": (assert, ctx) => async function (text, name) {
                let room = roomNamed(name);
                let comment = server.create('comment', {
                    relatedId: room.id, relatedTo: 'chatrooms', comment: text, dateCreated: '2026-11-30 11:00:00'
                });
                let changes = { relatedId: room.id, relatedTo: 'chatrooms', comment: text, dateCreated: '2026-11-30 11:00:00' };
                await deliver(this.owner, ctx, 'chatroom.comment.created', 'comment', comment.id, changes);
                // Gaia sends the same event again when it is redelivered: the message must still show once
                await deliver(this.owner, ctx, 'chatroom.comment.created', 'comment', comment.id, changes);
                assert.ok(true, 'message delivered');
            }
        },
        {
            "A message arrives in a thread of another project": (assert, ctx) => async function () {
                await deliver(this.owner, ctx, 'chatroom.comment.created', 'comment', '99999', { relatedId: '99999', relatedTo: 'chatrooms', comment: 'Elsewhere' });
                assert.ok(true, 'event sent');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
