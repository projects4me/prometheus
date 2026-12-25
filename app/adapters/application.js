/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import JSONAPIAdapter from '@ember-data/adapter/json-api';
import ENV from "prometheus/config/environment";
import { singularize } from 'ember-inflector';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import AdapterError, { ConflictError } from '@ember-data/adapter/error';
import ForbiddenError from './errors/forbidden-error';
import UnauthorizedError from './errors/unauthorized-error';
import { logAuthEvent } from 'prometheus/utils/auth/auth-log';
import { waitForPromise } from '@ember/test-waiters';
import { buildTraceparent, correlationIdFrom } from 'prometheus/utils/traceparent';

/**
 * This is the application adapter that fetches the information from the API.
 * In order to be able to handle data effectively we are using the JSONAPI
 * standards.
 *
 * @class Application
 * @namespace Prometheus.Adapter
 * @uses DataAdapterMixin
 * @todo retrieve the host name from the configurations.
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class ApplicationAdapter extends JSONAPIAdapter {
    @tracked namespace = 'api/v' + ENV.api.version;
    @tracked host = ENV.api.host;

    /**
     * The session service (services/session.js) that will be used
     * in order to verify whether the used is authenticated
     *
     * @property session
     * @type Object
     * @for Application
     * @public
     */
    @service session;

    /**
     * Hermes client used to mark REST writes so this tab can drop its own
     * domain:event echo.
     *
     * @property hermes
     * @type Ember.Service
     * @for Application
     * @public
     */
    @service hermes;

    /**
     * Last response meta
     * @type {Object}
     * @public
     */
    lastResponseMeta = {};

    get headers() {
        const headers = {};
        if (this.session.isAuthenticated) {
            headers['Authorization'] = `Bearer ${this.session.data.authenticated.access_token}`;
        }
        headers['traceparent'] = buildTraceparent();
        return headers;
    }

    pathForType(modelname) {
        return singularize(modelname);
    }

    /**
     * The request record.save() sends for this snapshot, without sending it: `POST` (createRecord)
     * carries the whole record plus its adapterOptions as `meta`; `PATCH` (updateRecord) carries only
     * the changed attributes plus `extraUpdateAttributes`. createRecord, updateRecord and the bulk
     * service (services/bulk.js) all build their request here, so a batched save matches a direct one.
     *
     * @method saveRequestFor
     * @param {Object} store The store
     * @param {Object} snapshot The record's snapshot
     * @param {String} method 'POST' or 'PATCH'
     * @return {Object|null} { method, url, data }, or null when a PATCH has nothing to send
     * @public
     */
    saveRequestFor(store, snapshot, method) {
        const type = snapshot.modelName;
        const serializer = store.serializerFor(type);
        let data = {};

        serializer.serializeIntoHash(data, type, snapshot, { includeId: true });

        if (method === 'POST') {
            if (snapshot.adapterOptions) {
                data.meta = {
                    ...data.meta,
                    ...snapshot.adapterOptions
                };
            }
            return { method, url: this.buildURL(type, null, snapshot, 'createRecord'), data };
        }

        //pick only updated attributes
        let updatedAttributes = _.pick(data.data.attributes, Object.keys(snapshot.changedAttributes()));

        if (_.isEmpty(updatedAttributes)) {
            return null;
        }

        data.data.attributes = _.assign(updatedAttributes, this.extraUpdateAttributes(snapshot));

        return { method, url: this.buildURL(type, snapshot.id, snapshot, 'updateRecord'), data };
    }

    /**
     * Attributes a model's PATCH sends besides the changed ones (e.g. the issue's isReopened flag).
     *
     * @method extraUpdateAttributes
     * @param {Object} snapshot The record's snapshot
     * @return {Object} The extra attributes, none by default
     * @public
     */
    extraUpdateAttributes() {
        return {};
    }

    /**
     * Creates a record and notes the local write (before and after the XHR)
     * so Hermes can drop this tab's domain:event echo.
     * 
     * @method createRecord
     * @param {*} store 
     * @param {Object} type - The type of the record to be created
     * @param {Object} snapshot - The snapshot of the record to be created
     * @returns {Object} The data of the created record
     */
    createRecord(store, type, snapshot) {
        const { url, data } = this.saveRequestFor(store, snapshot, 'POST');

        this.noteLocalWrite(type.modelName, snapshot.id);
        return this.ajax(url, 'POST', { data }).then((payload) => {
            this.noteLocalWrite(type.modelName, snapshot.id || payload?.data?.id);
            return payload;
        });
    }    

    /**
     * Updates a record with only changed attributes (PATCH). Notes the local
     * write so Hermes can drop this tab's domain:event echo.
     * 
     * @method updateRecord
     * @param {*} store 
     * @param {*} schema 
     * @param {*} snapshot 
     * @returns {Promise|Boolean} The request, or false when nothing changed
     */
    updateRecord(store, schema, snapshot) {
        const request = this.saveRequestFor(store, snapshot, 'PATCH');

        if (!request) {
            return false;
        }

        this.noteLocalWrite(snapshot.modelName, snapshot.id);
        return this.ajax(request.url, 'PATCH', { data: request.data });
    }

    /**
     * This hook is triggered when user got response against an API call. We're using this hook to set and return object
     * of type AdapterError if user get an error as a response against an API call.
     * 
     * @method handleResponse
     * @param {*} status 
     * @param {*} headers 
     * @param {*} payload 
     * @param {*} requestData 
     * @returns {Object}
     */
    handleResponse(status, headers, payload, requestData) {
        if (!this.isSuccess(status, headers, payload)) {
            const adapterError = this._createErrorResponse(status, payload);
            adapterError.correlationId = correlationIdFrom(payload, headers);
            return adapterError;
        }
        super.init(status, headers, payload, requestData);
        this.lastResponseMeta = payload.meta;
        return payload;
    }

    /**
     * This method is called when server throws an error against the API call. In this method we're creating the adapter error
     * object according to the type of status code.
     * 
     * @param {number} status 
     * @param {Object} payload 
     * @returns {Object}
     */
    _createErrorResponse(status, payload) {
        let adapterError = null;
        switch (status) {
            case 401:
                adapterError = new UnauthorizedError('Unauthorized request');
                break;
            case 403:
                adapterError = new ForbiddenError(payload.error);
                break;
            case 404:
                // an unknown record answers with its reason in `messages`; keep it when there is one
                adapterError = Array.isArray(payload?.messages) && payload.messages.length
                    ? new AdapterError(payload.messages.map(message => ({ title: 'Not Found', detail: message })))
                    : new AdapterError(payload.error);
                break;
            case 409:
                // the thing to create exists already (a direct chat room): callers read `errors[0].status`
                adapterError = new ConflictError(Array.isArray(payload?.messages) && payload.messages.length
                    ? payload.messages.map(message => ({ status: '409', title: 'Conflict', detail: message }))
                    : [{ status: '409', title: 'Conflict', detail: payload?.error_description ?? (payload?.error ? String(payload.error) : 'The record exists already'), ...(payload?.error && { code: payload.error }), ...(payload?.meta && { meta: payload.meta }) }]);
                break;
            case 422:
                // Gaia answers a rejected save with { status: 'ERROR', messages: [...] }; keep the messages
                adapterError = Array.isArray(payload?.messages) && payload.messages.length
                    ? new AdapterError(payload.messages.map(message => ({ status: '422', title: 'Unprocessable Entity', detail: message })))
                    : new AdapterError([{ status: '422', title: 'Unprocessable Entity', detail: payload?.error ? (payload.error_description ?? String(payload.error)) : 'The request was rejected', ...(payload?.meta && { code: payload.error, meta: payload.meta }) }]);
                break;
            default:
                adapterError = new AdapterError(payload.error);
                break;
        }

        return adapterError;
    }

    /**
     * Builds the URL for deleting a record, with optional query parameters.
     * 
     * @param {string|number} id - The ID of the record to be deleted
     * @param {string} modelName - The name of the model
     * @param {object} snapshot - The snapshot containing adapter options
     * @returns {string} The complete URL for the delete operation
     * @override
     */
    urlForDeleteRecord(id, modelName, snapshot) {
        let baseUrl = super.urlForDeleteRecord(...arguments);
        const queryParams = snapshot?.adapterOptions?.queryParams || {};
        
        if (Object.keys(queryParams).length > 0) {
          baseUrl = `${baseUrl}?${new URLSearchParams(queryParams)}`;
        }
        
        return baseUrl;
    }

    /**
     * Note the delete before the request so the live echo cannot beat the XHR.
     *
     * @method deleteRecord
     * @param {Object} store Ember Data store
     * @param {Object} type Model class / type info
     * @param {Object} snapshot Record snapshot being deleted
     * @returns {Promise}
     * @public
     */
    deleteRecord(store, type, snapshot) {
        this.noteLocalWrite(type.modelName, snapshot.id);
        return super.deleteRecord(store, type, snapshot);
    }

    /**
     * Record a REST write this tab originated so hermes can drop the echo.
     *
     * @method noteLocalWrite
     * @param {String} type Ember Data model name
     * @param {String} id Record id
     * @returns {void}
     * @private
     */
    noteLocalWrite(type, id) {
        if (type && id) {
            this.hermes?.noteLocalWrite(type, id);
        }
    }

    /**
     * Ensures a fresh access token before API calls and retries once after a
     * forced refresh on 401 / UnauthorizedError.
     *
     * @param {String} url - The URL to make the request to
     * @param {String} type - The type of the request
     * @param {Object} options - The options for the request
     * @param {Boolean} [isUnauthorizedRetry=false] - Internal retry guard
     * @returns {Promise} The response from the server
     * @method ajax
     */
    ajax(url, type, options, isUnauthorizedRetry = false) {
        // Ember Data 4.12 sends requests through the native fetch, which the test helpers do not wait for
        // (the old ember-fetch did); the waiter keeps settled() waiting for direct adapter.ajax calls too.
        return waitForPromise(this._ajaxWithFreshToken(url, type, options, isUnauthorizedRetry));
    }

    /**
     * The request behind ajax: refreshes the token first and retries once after a 401.
     *
     * @method _ajaxWithFreshToken
     * @param {String} url - The URL to make the request to
     * @param {String} type - The type of the request
     * @param {Object} options - The options for the request
     * @param {Boolean} isUnauthorizedRetry - Internal retry guard
     * @returns {Promise} The response from the server
     * @private
     */
    async _ajaxWithFreshToken(url, type, options, isUnauthorizedRetry) {
        if (this.session.isAuthenticated) {
            await this.session.ensureFreshToken();
        }

        try {
            return await super.ajax(url, type, options);
        } catch (error) {
            if (
                !isUnauthorizedRetry &&
                error instanceof UnauthorizedError &&
                this.session.isAuthenticated
            ) {
                logAuthEvent('401 retry', { url: String(url).split('?')[0] });
                await this.session.ensureFreshToken({ force: true });
                return this.ajax(url, type, options, true);
            }

            throw error;
        }
    }
}