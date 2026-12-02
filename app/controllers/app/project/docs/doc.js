/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller from '@ember/controller';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * The read-only doc page: what the paper shows and the Retry of a failed load
 *
 * @class Doc
 * @namespace Prometheus.Controllers
 * @module App.Project.Docs
 * @extends Controller
 */
export default class AppProjectDocsDocController extends Controller {
    @service router;

    get doc() {
        return this.model?.doc;
    }

    get isNotFound() {
        return this.model?.error === 'notfound';
    }

    get hasFailed() {
        return this.model?.error === 'failed';
    }

    /**
     * The html to show, empty when the doc has no content yet
     *
     * @property html
     * @type String
     */
    get html() {
        return (this.model?.content?.html ?? '').trim();
    }

    /**
     * The modifier of the doc as the avatar takes it
     *
     * @property modifier
     * @type Object
     */
    get modifier() {
        return { id: this.doc?.modifiedUser, name: this.doc?.modifiedUserName };
    }

    @action
    retry() {
        return this.router.refresh();
    }
}
