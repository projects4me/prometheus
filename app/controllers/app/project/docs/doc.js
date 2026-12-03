/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller, { inject as controller } from '@ember/controller';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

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

    @controller('app.project.docs') docsController;

    /** Whether the Page settings modal is open */
    @tracked showSettings = false;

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
    openSettings() {
        this.showSettings = true;
    }

    @action
    closeSettings() {
        this.showSettings = false;
    }

    /**
     * The settings were saved: the list loads again, so the row shows the new title and the list sorts by the new
     * modified date. The paper and the lock icon read the same record.
     *
     * @method settingsSaved
     */
    @action
    settingsSaved() {
        return this.docsController.reload();
    }

    @action
    retry() {
        return this.router.refresh();
    }
}
