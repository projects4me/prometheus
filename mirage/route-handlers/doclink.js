/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { Response } from 'miragejs';
import getRequestData from '../helpers/parse-request';
import applyQuery from '../helpers/apply-query';

const TYPES = ['references', 'relates'];

// Gaia answers a refused save with { status: 'ERROR', messages: [...] }
const refuse = (message) => new Response(422, {}, { status: 'ERROR', messages: [message] });

/**
 * Doc links (Gaia Docs D-018). GET filters on the `(Doclink.field : value)` conditions of the query (sourceDocId,
 * targetDocId) and honours `limit`. POST refuses what Gaia's DocLinkRules refuse (an unknown type, a self link, a
 * missing doc, a duplicate) with Gaia's messages and takes both project ids from the docs.
 */
export function register(server) {
    server.get('/doclink', (schema, request) => {
        let links = applyQuery(schema.doclinks.all(), request);
        let limit = parseInt(request.queryParams.limit, 10);
        if (limit > 0) {
            links = schema.doclinks.find(links.models.slice(0, limit).map((link) => link.id));
        }
        return links;
    });

    server.post('/doclink', (schema, request) => {
        let { sourceDocId, targetDocId, type } = getRequestData(request).attributes;
        if (!TYPES.includes(type)) {
            return refuse('The link type must be references or relates.');
        }
        if (String(sourceDocId) === String(targetDocId)) {
            return refuse('A doc cannot be linked to itself.');
        }
        let source = schema.docs.find(sourceDocId);
        let target = schema.docs.find(targetDocId);
        if (!source || !target) {
            return refuse('Both linked docs must exist.');
        }
        if (schema.doclinks.where((link) => String(link.sourceDocId) === String(sourceDocId) && String(link.targetDocId) === String(targetDocId) && link.type === type).length) {
            return refuse('These docs are already linked this way.');
        }
        return schema.doclinks.create({ sourceDocId: String(sourceDocId), targetDocId: String(targetDocId), type, projectId: String(source.projectId), targetProjectId: String(target.projectId), createdUser: '1', deleted: '0' });
    });

    server.delete('/doclink/:id', (schema, request) => {
        let link = schema.doclinks.find(request.params.id);
        if (!link) {
            return new Response(404, {}, { error: 'Doclink not found' });
        }
        // Gaia answers a delete with the record, as the adapter expects a payload
        link.destroy();
        return link;
    });
}
