import pushObjectInModel from '../helpers/push-object-in-model';
import getValueFromQuery from '../helpers/get-value-from-query';
import getRequestData from "../helpers/parse-request";
import limitModel from "../helpers/limit-model";
import sortByFields from '../helpers/model/sort-by-fields';
import sortModel from '../helpers/model/sort-model';

/**
 * The user list of the user browser: a case-insensitive CONTAINS match, the sort, and a page with the next link
 * while more rows follow
 */
function browserList(schema, request, ctx) {
    let params = request.queryParams;
    ctx.set('userRequests', [...(ctx.get('userRequests') || []), { ...params }]);
    let users = schema.users.all();
    for (let [, field, value] of (params.query || '').matchAll(/User\.(\w+) CONTAINS ([^)]+)/g)) {
        let needle = value.trim().replace(/^["']|["']$/g, '').toLowerCase();
        users = users.filter(user => String(user[field] ?? '').toLowerCase().includes(needle));
    }
    if (params.sort) {
        users = sortByFields(params.sort, params.order, users);
    }
    let total = users.length;
    let limit = Number(params.limit);
    let page = Math.max(1, Number(params.page) || 1);
    if (limit > 0) {
        users = users.slice((page - 1) * limit, page * limit);
    }
    users.meta = { links: limit > 0 && total > page * limit ? { next: { href: `/user?page=${page + 1}` } } : {} };
    return users;
}

export function register(server, ctx) {
    server.get('/user', (schema, request) => {
        // The user browser (CONTAINS searches, paged with meta.links.next like Gaia) has its own handler
        if (/User\.\w+ CONTAINS/.test(request.queryParams.query || '') || (request.queryParams.fields || '').includes('profilePicture')) {
            return browserList(schema, request, ctx);
        }
        let model = schema.users.all();

        //sort model ~ if applied
        model = sortModel(request.queryParams.sort, request.queryParams.order, model, ctx.get('sortDataType'));

        //limit model ~ if applied
        model = limitModel(request.queryParams.limit, model, request.queryParams.page);

        let userQuery = request.queryParams.query;

        let field = ctx.get('fieldSearched');
        field = field ? field : 'User.id';

        let value = getValueFromQuery(field, userQuery);

        if (value && field == 'User.id') {
            pushObjectInModel(model, schema.users.find(value));
        } else if (value) {
            field = field.replace('User.', '');
            model = schema.users.where({ [field]: value });
        }

        if(ctx.get('userCustomCallback')) {
            return ctx.get('userCustomCallback')(model, userQuery);
        }
        return model;
    });

    server.get('/user/:id', (schema, request) => {
        let id = request.params.id;
        if (id === "me") {
            id = ctx.get('currentUser').id
        }
        let model = schema.users.find(id);
        return model;
    });

    server.patch('/user/:id', (schema, request) => {
        let id = request.params.id;
        let requestData = getRequestData(request);
        let user = schema.users.find(id);

        user.update(requestData.attributes);

        return user;
    });

    server.delete('/user/:id', (schema, request) => {
        let id = request.params.id;
        let model = schema.users.find(id);
        schema.users.find(id).destroy();
        return model;
    });

    server.post('/user', (schema, request) => {
        let requestData = JSON.parse(request.requestBody).data;
        let user = server.create('user');

        user.update(requestData.attributes);
        ctx.set('latestCreatedUser', user);
        return user;
    });
}