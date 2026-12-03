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

    @service tags;

    @service acl;

    @service toasts;

    @service intl;

    @controller('app.project.docs') docsController;

    /** Whether the Page settings modal is open */
    @tracked showSettings = false;

    /** Whether the tags modal is open */
    @tracked showTags = false;

    /** The tags after the modal saved them, null while the ones of the route are current */
    @tracked reloadedTags = null;

    /**
     * Counts the tag reloads, so only the latest one sets the shown tags
     *
     * @property tagsRequest
     * @type {Number}
     */
    tagsRequest = 0;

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

    /**
     * The tags the paper shows: the reloaded ones after a save, else the ones the route loaded
     *
     * @property tagList
     * @type Array
     */
    get tagList() {
        return this.reloadedTags ?? this.model?.tags ?? [];
    }

    /**
     * Whether the user may change tags: they can add or remove them
     *
     * @property canEditTags
     * @type Boolean
     */
    get canEditTags() {
        return this.acl.checkAccess('tagged.create') || this.acl.checkAccess('tagged.delete');
    }

    @action
    openTags() {
        this.showTags = true;
    }

    @action
    closeTags() {
        this.showTags = false;
    }

    /**
     * The tags modal saved: the tags of the doc load again. A failed reload keeps the tags shown.
     *
     * @method tagsSaved
     */
    @action
    async tagsSaved() {
        let docId = this.doc?.id;
        let request = ++this.tagsRequest;
        try {
            let list = await this.tags.forRecord('doc', docId);
            if (!this.isDestroying && !this.isDestroyed && this.doc?.id === docId && request === this.tagsRequest) {
                this.reloadedTags = list;
            }
        } catch (error) {
            console.error('The tags of the doc could not be loaded', error);
        }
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

    /**
     * The doc was deleted: the settings close, a toast confirms, the list loads again without it and the app
     * goes to the docs index. A failed reload keeps the list as it was.
     *
     * @method docDeleted
     */
    @action
    async docDeleted() {
        this.showSettings = false;
        this.toasts.show({ text: this.intl.t('components.docs.settingsModal.deleted'), kind: 'success', duration: 3000 });
        try {
            await this.docsController.reload();
        } catch {
            // the list catches up on its next load
        }
        await this.router.transitionTo('app.project.docs.index');
    }

    @action
    retry() {
        return this.router.refresh();
    }
}
