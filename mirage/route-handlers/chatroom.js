import getRequestData from "../helpers/parse-request";
import directKey from "prometheus/utils/chat/direct-key";
import { Response } from 'miragejs';

const notFound = () => new Response(404, {}, { errors: [{ status: '404', title: 'Chatroom not found' }] });

export function register(server, ctx) {
    server.get('/chatroom', (schema) => schema.chatrooms.all());

    server.get('/chatroom/:id', (schema, request) => schema.chatrooms.find(request.params.id) ?? notFound());

    server.post('/chatroom', (schema, request) => {
        let attributes = { ...getRequestData(request).attributes };
        if (attributes.roomType === 'direct') {
            // Gaia derives the key from the creator and the other user; the client never sends it
            attributes.directKey = directKey(ctx?.get('currentUser')?.id, attributes.directUserId);
            // One direct thread per pair of users in a project, like Gaia
            let existing = schema.chatrooms.findBy({ roomType: 'direct', directKey: attributes.directKey, projectId: attributes.projectId });
            if (existing) {
                return new Response(409, {}, { errors: [{ status: '409', title: 'A direct thread already exists for this pair' }] });
            }
        }
        return server.create('chatroom', attributes);
    });

    server.patch('/chatroom/:id', (schema, request) => {
        let requestData = getRequestData(request);
        let room = schema.chatrooms.find(requestData.id);
        if (!room) {
            return notFound();
        }
        // Gaia sets the room type and the direct pair on create only
        let changes = { ...requestData.attributes };
        ['roomType', 'directUserId', 'directKey'].forEach((name) => delete changes[name]);
        room.update(changes);
        return room;
    });
}
