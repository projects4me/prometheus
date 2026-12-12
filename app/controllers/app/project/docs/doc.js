/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller, { inject as controller } from '@ember/controller';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import UrlState from 'prometheus/utils/state/url-state';
import UnloadGuard from 'prometheus/utils/docs/unload-guard';
import { deriveSaveStatus } from 'prometheus/utils/docs/save-status';

/**
 * The page state kept in the URL: History open (`?history=1`), the History filter (`?versions=named`), Review notes
 * open (`?notes=1`) and Linked docs open (`?links=1`)
 *
 * @property URL_PARAMS
 * @type Object
 */
export const URL_PARAMS = {
    history: { default: '', type: 'string' },
    versions: { default: 'all', type: 'string' },
    version: { default: '', type: 'string' },
    compare: { default: '', type: 'string' },
    notes: { default: '', type: 'string' },
    links: { default: '', type: 'string' }
};

/**
 * The doc page: what the paper shows (the editor once the collab connection has synced, else the read-only body) and
 * the Retry of a failed load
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

    @service hermes;

    @service store;

    @service viewport;

    @service docCollab;

    @service docNotes;

    @service currentUser;

    @controller('app.project.docs') docsController;

    queryParams = ['history', 'versions', 'version', 'compare', 'notes', 'links'];

    /** '1' while the History pane is open */
    @tracked history = '';

    /** The History filter: all or named */
    @tracked versions = 'all';

    /** The count of versions the History pane reports */
    @tracked versionCount = 0;

    /** The id of the version shown read-only in the page pane, empty for the current content */
    @tracked version = '';

    /** The other side of the compare: `current` or a version id, empty when not comparing */
    @tracked compare = '';

    /** '1' while the Review notes pane is open */
    @tracked notes = '';

    /** '1' while the Linked docs pane is open */
    @tracked links = '';

    /** The count of links the Linked docs pane reports, null until it has loaded */
    @tracked linkCount = null;

    /** The id of the note picked in the paper, shown selected in the Review notes list */
    @tracked selectedNoteId = null;

    /** The note whose block the paper puts in view: `{ id }`, a new object for every Show */
    @tracked noteFocus = null;

    urlState = new UrlState(this, { schema: URL_PARAMS, routeName: 'app.project.docs.doc' });

    get canSeeHistory() {
        return this.acl.checkAccess('docversion.read');
    }

    get isHistoryOpen() {
        return this.history === '1' && this.canSeeHistory;
    }

    /** The selected version id, null while the current content shows */
    get selectedVersionId() {
        return this.canSeeHistory && this.version ? this.version : null;
    }

    /** The other side of the compare, null unless a version is selected to compare */
    get compareWith() {
        return this.selectedVersionId && this.compare && this.compare !== this.selectedVersionId ? this.compare : null;
    }

    get isHistoryNamed() {
        return this.versions === 'named';
    }

    get historyCount() {
        return this.versionCount || null;
    }

    /** Whether Review notes can show: the doc has a collab server, whose Y.Doc holds the notes */
    get canSeeNotes() {
        return this.docCollab.available;
    }

    get isNotesOpen() {
        return this.notes === '1' && this.canSeeNotes;
    }

    /** The notes a person still has to act on (open and orphaned), for the button and the pane */
    get notesCount() {
        return this.docNotes.pendingCount || null;
    }

    /** Whether the person may resolve and dismiss notes: the same rule as editing the body */
    get canActOnNotes() {
        return this.showEditor && this.canEditBody;
    }

    /** Whether the Linked docs pane is open */
    get isLinksOpen() {
        return this.links === '1';
    }

    /** Whether the person may add and remove the doc's links: Gaia authorizes a link by its source doc's `doc.update` */
    get canEditLinks() {
        return this.acl.checkAccess('doc.update');
    }

    /** Whether the Name this version modal is open */
    @tracked showNameVersion = false;

    /** Counts the saved names, so the versions list is rendered anew and loads again */
    @tracked versionsReload = 0;

    /** The key of the versions list: the doc and the reload count */
    get versionsKey() {
        return `${this.doc?.id}:${this.versionsReload}`;
    }

    /**
     * Whether Name this version shows: the user may update docs, the doc is not locked, the collab connection is
     * connected and the server does not hold it read-only
     *
     * @property canNameVersion
     * @type Boolean
     */
    get canNameVersion() {
        return Boolean(this.doc)
            && !this.doc.locked
            && this.acl.checkAccess('doc.update')
            && this.docCollab.status === 'connected'
            && !this.docCollab.readOnly;
    }

    /**
     * Whether the paper shows the editor: the collab connection of this doc has synced its Y.Doc. Before that, or
     * without a collab server, the paper shows the read-only body.
     *
     * @property showEditor
     * @type Boolean
     */
    get showEditor() {
        return Boolean(this.doc)
            && this.docCollab.docId === String(this.doc.id)
            && Boolean(this.docCollab.ydoc)
            && this.docCollab.synced;
    }

    /**
     * Whether the editor takes edits: the user may update doc content, the doc is not locked, the connection is not
     * closed or read-only, and the server holds the doc in the schema version of this editor (Deltos)
     *
     * @property canEditBody
     * @type Boolean
     */
    get canEditBody() {
        return this.mayEditBody && this.docCollab.status !== 'closed';
    }

    /**
     * Whether the person and the doc allow edits, whatever the connection is doing: the save status shows then
     *
     * @property mayEditBody
     * @type Boolean
     */
    get mayEditBody() {
        return this.showEditor
            && !this.doc.locked
            && this.acl.checkAccess('doccontent.update')
            && !this.docCollab.readOnly
            && this.docCollab.schemaCompatible;
    }

    /**
     * The state of the save status (saved, saving, offline or unsaved), null while the editor is not editable
     *
     * @property saveStatus
     * @type Object|null
     */
    get saveStatus() {
        if (!this.mayEditBody) {
            return null;
        }
        return deriveSaveStatus({
            connection: this.docCollab.status,
            unsyncedChanges: this.docCollab.unsyncedChanges,
            unsavedSince: this.docCollab.unsavedSince
        });
    }

    /**
     * The banner over the paper while the editor cannot be edited: a newer schema, a locked doc, or read-only
     * access. Null when there is nothing to say.
     *
     * @property paperBanner
     * @type Object|null
     */
    get paperBanner() {
        if (!this.showEditor) {
            return null;
        }
        if (!this.docCollab.schemaCompatible) {
            return {
                id: 'schema',
                kind: 'warn',
                text: this.intl.t('components.docs.stateBanner.schema'),
                actions: [{ label: this.intl.t('components.docs.stateBanner.reloadAction'), onAction: () => this.reloadPage() }]
            };
        }
        let locked = this.doc.locked || (this.docCollab.readOnly && this.docCollab.accessReason === 'locked');
        if (locked) {
            return { id: 'locked', kind: 'info', text: this.intl.t('components.docs.stateBanner.locked'), actions: [] };
        }
        if (this.docCollab.readOnly || !this.acl.checkAccess('doccontent.update')) {
            return { id: 'readOnly', kind: 'info', text: this.intl.t('components.docs.stateBanner.readOnly'), actions: [] };
        }
        return null;
    }

    /**
     * Reloads the page, so the editor starts on the doc as the server holds it
     *
     * @method reloadPage
     */
    reloadPage() {
        window.location.reload();
    }

    /**
     * Warns before the tab closes while the provider has changes the server has not taken
     *
     * @property unloadGuard
     * @type UnloadGuard
     */
    unloadGuard = new UnloadGuard(() => this.mayEditBody && (this.docCollab.unsyncedChanges > 0 || Boolean(this.docCollab.unsavedSince)));

    /**
     * Opens the collab connection of the open doc; History stays view and compare only without a collab server
     *
     * @method openCollab
     */
    openCollab() {
        this.restoredDisposer?.();
        this.restoredDisposer = this.docCollab.on('restored', (message) => this.docRestored(message));
        this.deletedDisposer?.();
        this.deletedDisposer = this.docCollab.on('deleted', () => this.collabDeleted());
        this.refusedDisposer?.();
        this.refusedDisposer = this.docCollab.on('suggestion.refused', () => this.suggestionRefused());
        this.unloadGuard.start();
        this.selectedNoteId = null;
        this.noteFocus = null;
        let docId = this.model?.doc?.id;
        if (docId && this.docCollab.available) {
            this.docCollab.open(String(docId));
        } else {
            this.docCollab.close();
        }
    }

    /**
     * Closes the collab connection
     *
     * @method closeCollab
     */
    closeCollab() {
        this.restoredDisposer?.();
        this.restoredDisposer = null;
        this.deletedDisposer?.();
        this.deletedDisposer = null;
        this.refusedDisposer?.();
        this.refusedDisposer = null;
        this.unloadGuard.stop();
        this.showNameVersion = false;
        this.docCollab.close();
    }

    /**
     * A person rejected a suggestion in the editor: sends the reason, when one was given, to the collab server
     *
     * @method suggestionRejected
     * @param {String} suggestionId
     * @param {String} reason
     */
    @action
    suggestionRejected(suggestionId, reason) {
        this.docCollab.sendDecisionReason(suggestionId, reason);
    }

    restoredDisposer = null;

    deletedDisposer = null;

    refusedDisposer = null;

    /**
     * The collab server undid a decision on somebody else's proactive suggestion: a short notice says why.
     *
     * @method suggestionRefused
     */
    suggestionRefused() {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.toasts.show({ text: this.intl.t('components.docs.suggestion.refused'), kind: 'info', duration: 4000 });
    }

    /**
     * The collab server said the doc was deleted, or closed the connection with 4401
     *
     * @method collabDeleted
     */
    collabDeleted() {
        if (this.isDestroying || this.isDestroyed || this.isDeleted || !this.model?.doc) {
            return;
        }
        this.markDeleted();
    }

    /** The content after a restore, null while the one of the route is current */
    @tracked reloadedContent = null;

    /**
     * Counts the content reloads, so only the latest one sets the shown content
     *
     * @property contentRequest
     * @type {Number}
     */
    contentRequest = 0;

    /**
     * Whether Restore this version shows; the rules of naming a version apply
     *
     * @property canRestoreVersion
     * @type Boolean
     */
    get canRestoreVersion() {
        return this.canNameVersion;
    }

    /**
     * This client restored a version: it shows the current content again, with a toast
     *
     * @method versionRestored
     */
    @action
    versionRestored() {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.restoredHere = true;
        this.toasts.show({ text: this.intl.t('components.docs.restoreVersion.restored'), kind: 'success', duration: 3000 });
        this.urlState.set({ version: '', compare: '' });
        return this.reloadAfterRestore();
    }

    /** Set when this tab's own restore ran, so its broadcast does not reload and toast a second time */
    restoredHere = false;

    /**
     * Another client (or another tab) restored a version of the open doc: the content and the History list load
     * again and a toast names who did it. The requester's own restore gets no second toast.
     *
     * @method docRestored
     * @param {Object} message The `restored` message, `by` is the user id
     */
    async docRestored(message) {
        if (this.isDestroying || this.isDestroyed || !this.doc) {
            return;
        }
        let by = message?.by === undefined || message?.by === null ? '' : String(message.by);
        if (by !== '' && by === String(this.currentUser.user?.id)) {
            if (this.restoredHere) {
                // this tab asked for it: versionRestored already toasted and reloaded
                this.restoredHere = false;
                return;
            }
            // the same user restored from another tab: this tab leaves the old preview and reloads, without a toast
            this.urlState.set({ version: '', compare: '' });
            return this.reloadAfterRestore();
        }
        let docId = this.doc.id;
        let name = this.intl.t('components.docs.restoreVersion.someone');
        if (by !== '') {
            try {
                let user = await this.store.findRecord('user', by);
                name = user?.name || user?.username || name;
            } catch {
                // the toast says "Someone"
            }
        }
        if (this.isDestroying || this.isDestroyed || this.doc?.id !== docId) {
            return;
        }
        this.toasts.show({ text: this.intl.t('components.docs.restoreVersion.restoredBy', { user: name }), kind: 'info', duration: 3000 });
        this.urlState.set({ version: '', compare: '' });
        return this.reloadAfterRestore();
    }

    /**
     * Reads the body of the doc and the History list again; a failed read keeps what is shown
     *
     * @method reloadAfterRestore
     */
    async reloadAfterRestore() {
        let docId = this.doc?.id;
        if (!docId) {
            return;
        }
        this.versionsReload++;
        let request = ++this.contentRequest;
        try {
            let contents = await this.store.query('doccontent', { query: `(Doccontent.docId : ${docId})`, limit: 1 });
            if (!this.isDestroying && !this.isDestroyed && this.doc?.id === docId && request === this.contentRequest) {
                this.reloadedContent = contents.slice()[0] ?? null;
            }
        } catch (error) {
            console.error('The content of the doc could not be reloaded', error);
            if (!this.isDestroying && !this.isDestroyed) {
                this.toasts.show({ text: this.intl.t('components.docs.restoreVersion.reloadFailed'), kind: 'error', duration: 5000 });
            }
        }
    }

    @action
    openNameVersion() {
        this.showNameVersion = true;
    }

    @action
    closeNameVersion() {
        this.showNameVersion = false;
    }

    /**
     * The server named the version: a toast confirms, the list loads again and the new version is selected
     *
     * @method versionNamed
     * @param {String} versionId
     */
    @action
    versionNamed(versionId) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.toasts.show({ text: this.intl.t('components.docs.nameVersionModal.named'), kind: 'success', duration: 3000 });
        this.versionsReload++;
        this.urlState.set({ version: String(versionId), compare: '' });
    }

    /**
     * Loads the version list again, e.g. after a name request timed out but may still have been saved
     *
     * @method reloadVersions
     */
    @action
    reloadVersions() {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.versionsReload++;
    }

    @action
    toggleHistory() {
        // a phone shows one sheet at a time
        this.urlState.set(this.isHistoryOpen ? { history: '' } : { history: '1', ...(this.viewport.isPhone ? { notes: '', links: '' } : {}) });
    }

    @action
    toggleNotes() {
        if (this.isNotesOpen) {
            this.closeNotes();
        } else {
            this.openNotes();
        }
    }

    @action
    openNotes() {
        this.urlState.set({ notes: '1', ...(this.viewport.isPhone ? { history: '', version: '', compare: '', links: '' } : {}) });
    }

    @action
    toggleLinks() {
        if (this.isLinksOpen) {
            this.closeLinks();
        } else {
            // a phone shows one sheet at a time
            this.urlState.set({ links: '1', ...(this.viewport.isPhone ? { history: '', version: '', compare: '', notes: '' } : {}) });
        }
    }

    @action
    closeLinks() {
        this.urlState.set({ links: '' });
    }

    /**
     * The Linked docs pane loaded: its count shows on the button and the pane
     *
     * @method linksLoaded
     * @param {Number} count
     */
    @action
    linksLoaded(count) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.linkCount = count;
    }

    @action
    closeNotes() {
        this.selectedNoteId = null;
        this.urlState.set({ notes: '' });
    }

    /**
     * A note picked in the paper: Review notes opens with it selected
     *
     * @method selectNote
     * @param {String} id
     */
    @action
    selectNote(id) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.selectedNoteId = id;
        if (!this.isNotesOpen) {
            this.openNotes();
        }
    }

    /**
     * Show in the list: the paper puts the note's block in view; a phone closes the sheet first
     *
     * @method showNote
     * @param {String} id
     */
    @action
    showNote(id) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.selectedNoteId = id;
        if (this.viewport.isPhone) {
            this.urlState.set({ notes: '' });
        }
        this.noteFocus = { id };
    }

    @action
    resolveNote(id) {
        if (this.canActOnNotes) {
            this.docNotes.resolve(id);
        }
    }

    @action
    dismissNote(id) {
        if (this.canActOnNotes) {
            this.docNotes.dismiss(id);
        }
    }

    @action
    closeHistory() {
        this.urlState.set({ history: '', version: '', compare: '' });
    }

    @action
    setVersionFilter(filter) {
        this.urlState.set({ versions: filter === 'named' ? 'named' : 'all' });
    }

    @action
    selectVersion(version) {
        this.urlState.set({ version: String(version.id) });
    }

    @action
    clearVersion() {
        this.urlState.set({ version: '', compare: '' });
    }

    @action
    startCompare() {
        this.urlState.set({ compare: 'current' });
    }

    @action
    closeCompare() {
        this.urlState.set({ compare: '' });
    }

    @action
    setCompareBase(id) {
        this.urlState.set({ version: String(id) });
    }

    @action
    setCompareAgainst(id) {
        this.urlState.set({ compare: String(id) });
    }

    @action
    versionsLoaded(count) {
        this.versionCount = count;
    }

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

    /** Whether the open doc was deleted by someone else */
    @tracked isDeleted = false;

    /**
     * Counts the reloads of the doc, so only the latest one counts
     *
     * @property docRequest
     * @type {Number}
     */
    docRequest = 0;

    reloadPending = false;

    hermesDisposer = null;

    get doc() {
        return this.isDeleted ? null : this.model?.doc;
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
        return ((this.reloadedContent ?? this.model?.content)?.html ?? '').trim();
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
        this.replayPendingReload();
    }

    /**
     * Reads the doc again when an event arrived while the Page settings were open
     *
     * @method replayPendingReload
     */
    replayPendingReload() {
        if (this.reloadPending && !this.isDeleted) {
            this.reloadPending = false;
            return this.reloadDoc();
        }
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

    /**
     * Registers for the doc events of the project; they are hints, the doc is read again from Gaia
     *
     * @method registerHermesIntents
     * @param {String} projectId
     */
    registerHermesIntents(projectId) {
        this.unregisterHermesIntents();
        if (!projectId) {
            return;
        }
        this.hermesDisposer = this.hermes.register(this, projectId, {
            'doc.updated': envelope => this.docChanged(envelope, () => this.reloadDoc()),
            'doc.deleted': envelope => this.docChanged(envelope, () => this.markDeleted())
        });
    }

    /**
     * Disposes the Hermes registration
     *
     * @method unregisterHermesIntents
     */
    unregisterHermesIntents() {
        this.hermesDisposer?.();
        this.hermesDisposer = null;
    }

    /**
     * Runs the callback when the event is about the open doc
     *
     * @method docChanged
     * @param {Object} envelope Domain-event envelope, the doc id is in meta or is the resource
     * @param {Function} callback
     */
    docChanged(envelope, callback) {
        let docId = envelope?.meta?.docId ?? envelope?.resource?.id;
        if (!this.doc || docId === undefined || String(docId) !== String(this.doc.id)) {
            return;
        }
        return callback();
    }

    /**
     * Reads the open doc and its tags again, so the title, the lock and the byline change in place. It waits
     * while the Page settings are open, so unsaved changes are not lost; the latest request wins.
     *
     * @method reloadDoc
     */
    async reloadDoc() {
        if (this.isDeleted) {
            return;
        }
        if (this.showSettings) {
            this.reloadPending = true;
            return;
        }
        let docId = this.doc.id;
        let request = ++this.docRequest;
        try {
            await this.store.findRecord('doc', docId, { reload: true });
            if (this.isDestroying || this.isDestroyed || this.isDeleted || request !== this.docRequest) {
                return;
            }
            let list = await this.tags.forRecord('doc', docId);
            if (!this.isDestroying && !this.isDestroyed && this.doc?.id === docId && request === this.docRequest && !this.isDeleted) {
                this.reloadedTags = list;
            }
        } catch (error) {
            // a failed reload keeps what is shown; a stale request is not worth a log
            if (request === this.docRequest && !this.isDeleted) {
                console.error('The doc could not be reloaded', error);
            }
        }
    }

    /**
     * The open doc was deleted: the paper gives way to a message and the record is unloaded
     *
     * @method markDeleted
     */
    markDeleted() {
        this.docRequest++;
        this.tagsRequest++;
        this.showSettings = false;
        this.showTags = false;
        this.reloadPending = false;
        let record = this.model?.doc;
        this.isDeleted = true;
        if (record && !record.isDestroyed && !record.isDestroying) {
            this.store.unloadRecord(record);
        }
    }

    @action
    retry() {
        return this.router.refresh();
    }
}
