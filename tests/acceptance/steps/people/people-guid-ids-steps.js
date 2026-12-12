import { currentURL } from '@ember/test-helpers';
import steps from '../steps';

export const given = function () {
    return [
        {
            "The project has the member $name with a GUID id": (assert, ctx) => async function (name) {
                server.create('user', { id: 'a52971946b18-fe39-46a0-986b65cab708', name });
                let project = server.schema.projects.find(ctx.get('currentProject').id);
                project.update({ members: server.schema.users.all().models });
                assert.ok(true, `${name} has a GUID id`);
            }
        },
        {
            "A direct people thread with $name has a GUID id": (assert, ctx) => async function (name) {
                let user = server.schema.users.findBy({ name });
                server.create('chatroom', {
                    id: 'b7c4e1d2a9f3-12ab-4c5d-8e6f01a2b3c4', roomType: 'direct', subject: null,
                    projectId: ctx.get('currentProject').id, dateModified: '2026-10-30 10:00:00',
                    directUserId: user.id, directUser: user
                });
                assert.ok(true, `Thread with ${name} has a GUID id`);
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The people pane stays on the draft with $name": (assert) => async function (name) {
                let user = server.schema.users.findBy({ name });
                assert.ok(currentURL().includes(`/people/new/${user.id}`), 'the draft URL is kept');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
