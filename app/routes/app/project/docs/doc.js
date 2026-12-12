/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from 'prometheus/routes/app';
import { service } from '@ember/service';
import UrlState from 'prometheus/utils/state/url-state';
import { URL_PARAMS } from 'prometheus/controllers/app/project/docs/doc';

/**
 * Whether a failed request means the record does not exist
 *
 * @method isNotFound
 * @param {Error} error
 * @return {Boolean}
 */
function isNotFound(error) {
    let status = String(error?.status ?? error?.errors?.[0]?.status ?? '');
    return status === '404' || Boolean(error?.errors?.some((item) => item.title === 'Not Found'));
}

/**
 * The doc pane of the Docs module: one doc, its content and its tags. The three are separate requests, never
 * relationships. A failed load is part of the model (not found, or a failure with Retry) so the pane can show it.
 *
 * @class Doc
 * @namespace Prometheus.Routes
 * @module App.Project.Docs
 * @extends App
 */
export default class AppProjectDocsDocRoute extends App {
    @service store;

    @service tags;

    /**
     * The requested module
     *
     * @property module
     * @type String
     * @default doc
     */
    module = 'doc';

    /**
     * The History pane's params; none refreshes the doc
     *
     * @property queryParams
     * @type Object
     */
    queryParams = UrlState.queryParamsConfig(URL_PARAMS);

    /**
     * Loads the doc, then its content and tags
     *
     * @method model
     * @param {Object} params
     * @return {Promise<Object>} doc, content, tags and the error ('notfound' or 'failed') when the load failed
     */
    async model(params) {
        let doc;
        try {
            doc = await this.store.findRecord('doc', params.doc_id, { reload: true });
        } catch (error) {
            return { doc: null, content: null, tags: [], error: isNotFound(error) ? 'notfound' : 'failed' };
        }

        if (String(doc.projectId) !== String(this.trackedProject.getProjectId())) {
            return { doc: null, content: null, tags: [], error: 'notfound' };
        }

        try {
            // Tags are optional: a failed tags request shows the doc without them
            let [contents, tags] = await Promise.all([
                this.store.query('doccontent', { query: `(Doccontent.docId : ${doc.id})`, limit: 1 }),
                this.tags.forRecord('doc', doc.id).catch(() => [])
            ]);
            return { doc, content: contents.slice()[0] ?? null, tags, error: null };
        } catch {
            return { doc, content: null, tags: [], error: 'failed' };
        }
    }

    /**
     * Hands the model to the controller (the base hook is for controllers that extend the Prometheus base)
     *
     * @method setupController
     * @param {Controller} controller
     * @param {Object} model
     * @protected
     */
    setupController(controller, model) {
        controller.set('model', model);
        controller.set('reloadedTags', null);
        controller.set('showTags', false);
        controller.set('isDeleted', false);
        controller.set('versionCount', 0);
        controller.set('linkCount', null);
        controller.set('showNameVersion', false);
        controller.set('reloadedContent', null);
        controller.openCollab();
        controller.registerHermesIntents(this.trackedProject.getProjectId());
    }

    /**
     * Disposes the Hermes registration when the doc pane is left
     *
     * @method resetController
     * @param {Controller} controller
     * @protected
     */
    resetController(controller) {
        UrlState.resetController(controller);
        controller.unregisterHermesIntents();
        controller.closeCollab();
    }
}
