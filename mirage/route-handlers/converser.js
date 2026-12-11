import { Response } from "miragejs";
import getRequestData from "../helpers/parse-request";
import applyQuery from "../helpers/apply-query";

export function register(server, ctx) {
    server.get('/converser', (schema, request) => applyQuery(schema.conversers.all(), request));

    server.get('/converser/:id', (schema, request) => schema.conversers.find(request.params.id));

    server.post('/converser', (schema, request) => server.create('converser', getRequestData(request).attributes));

    server.delete('/converser/:id', (schema, request) => {
        let converser = schema.conversers.find(request.params.id);
        if (!converser) {
            return new Response(404, {}, { errors: [{ status: '404', title: 'Converser not found' }] });
        }
        converser.destroy();
        return new Response(204);
    });
}
