/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { modifier } from 'ember-modifier';
import { toArray } from 'prometheus/utils/array/to-array';
import format from 'prometheus/utils/data/format';
import { issueStatusLabel } from 'prometheus/utils/issue-status/label';
import QuickViewData, { COMMENT_LIMIT, LINK_LIMIT } from 'prometheus/utils/issue/quick-view-data';
import {
    QUICK_VIEW_FIELDS, SAVED_FIELDS, readField, applyField, snapshotField, restoreField, isLinkConflict
} from 'prometheus/utils/issue/quick-view-fields';
import { saveIssueComment } from 'prometheus/utils/issue/issue-comment-writer';
import { loadPinned, savePinned } from 'prometheus/utils/issue/quick-view-pin';

/**
 * Elements whose arrow keys belong to them, not to previous/next
 *
 * @property FIELD_SELECTOR
 * @type String
 * @private
 */
const FIELD_SELECTOR = 'input, textarea, select, [contenteditable="true"], .ember-power-select-trigger, [role="listbox"]';

/**
 * Issue::QuickView opens an issue beside the task board, the gantt or the issue list: header with previous/next,
 * pin, open full issue and close; the subject and the fields edited in place, saving each at once with an Undo
 * toast; the links, the description and the latest comments with a reply box. It floats over the right side,
 * docks as a column when pinned, and is a peek bar then a full sheet on phones. The caller owns which issue is
 * open (and keeps it in the URL); the panel loads its own links and comments. Spec:
 * docs/ui/patterns/issue-quick-view.md.
 *
 * @class IssueQuickView
 * @namespace Prometheus.Components.Issue
 * @extends Component
 */
export default class IssueQuickViewComponent extends Component {
    @service store;
    @service intl;
    @service acl;
    @service toasts;
    @service issueRelations;
    @service viewport;

    /**
     * The data source of the panel
     *
     * @property data
     * @type QuickViewData
     * @private
     */
    data = new QuickViewData(this.store, this.issueRelations);

    /**
     * Counts the loads, so the answer for an issue the user has walked past is dropped
     *
     * @property loadToken
     * @type Number
     * @private
     */
    loadToken = 0;

    /**
     * The element that had focus before the panel opened; focus goes back to it on close
     *
     * @property returnFocus
     * @type HTMLElement|null
     * @private
     */
    returnFocus = null;

    @tracked loadedIssue = null;
    @tracked state = 'loading';
    @tracked statuses = [];
    @tracked links = [];
    @tracked linksLoading = true;
    @tracked comments = [];
    @tracked commentTotal = 0;
    @tracked descriptionExpanded = false;
    @tracked allComments = false;
    @tracked commentsLoading = false;
    @tracked storedPinned = loadPinned();
    @tracked sheetOpen = false;
    @tracked fieldErrors = {};

    /**
     * The component's own element, set once it is in the page
     *
     * @property rootElement
     * @type HTMLElement|null
     * @private
     */
    @tracked rootElement = null;

    constructor() {
        super(...arguments);
        this.load();
    }

    /**
     * The open issue: the record the caller passed, or the one loaded from @issueId
     *
     * @property issue
     * @type Object|null
     * @public
     */
    get issue() {
        return this.args.issue ?? this.loadedIssue;
    }

    /**
     * What identifies the open issue; when it changes the panel loads the new one
     *
     * @property issueKey
     * @type String
     * @public
     */
    get issueKey() {
        return String(this.args.issue?.id ?? this.args.issueId ?? '');
    }

    /**
     * @property isLoading
     * @type Boolean
     * @public
     */
    get isLoading() {
        return this.state === 'loading';
    }

    /**
     * @property isError
     * @type Boolean
     * @public
     */
    get isError() {
        return this.state === 'error';
    }

    /**
     * Whether the issue no longer exists (not found, or marked deleted by a live update)
     *
     * @property isDeleted
     * @type Boolean
     * @public
     */
    get isDeleted() {
        return this.state === 'deleted' || (this.state === 'ready' && String(this.issue?.deleted) === '1');
    }

    /**
     * @property isReady
     * @type Boolean
     * @public
     */
    get isReady() {
        return this.state === 'ready' && !this.isDeleted;
    }

    /**
     * Whether the user may change the issue
     *
     * @property canEdit
     * @type Boolean
     * @public
     */
    get canEdit() {
        return this.args.readOnly !== true && this.acl.checkAccess('issue.update');
    }

    /**
     * The fields the panel edits (@editableFields, all seven by default), less the ones it only shows
     *
     * @property editable
     * @type Object field → Boolean
     * @public
     */
    get editable() {
        let fields = this.args.editableFields ?? QUICK_VIEW_FIELDS;
        let editable = {};
        SAVED_FIELDS.forEach((field) => {
            editable[field] = this.canEdit && (field === 'subject' || fields.includes(field));
        });
        return editable;
    }

    /**
     * Docked as a column instead of floating: @pinned when the caller passes it, else the user's stored choice
     *
     * @property isPinned
     * @type Boolean
     * @public
     */
    get isPinned() {
        return this.args.pinned ?? this.storedPinned;
    }

    /**
     * Phones and tablets (up to $p4m-bp-tablet) get the peek bar and the full sheet
     *
     * @property isNarrow
     * @type Boolean
     * @public
     */
    get isNarrow() {
        return Boolean(this.viewport.isTablet);
    }

    /**
     * The layout modifier of the panel
     *
     * @property layout
     * @type String floating, pinned or sheet
     * @public
     */
    get layout() {
        if (this.isNarrow) {
            return 'sheet';
        }
        return this.isPinned ? 'pinned' : 'floating';
    }

    /**
     * Where the panel renders: in place (floating over the caller's container or docked in it), or at the end of
     * the body on phones, so the full sheet covers the screen whatever container the caller has
     *
     * @property host
     * @type HTMLElement|null
     * @public
     */
    get host() {
        if (!this.rootElement) {
            return null;
        }
        return this.isNarrow ? document.body : this.rootElement;
    }

    /**
     * On phones before the bar is tapped only the peek bar shows
     *
     * @property showPeek
     * @type Boolean
     * @public
     */
    get showPeek() {
        return this.isNarrow && !this.sheetOpen;
    }

    /**
     * The issue key shown in the header, e.g. AGAIA-12
     *
     * @property issueKeyLabel
     * @type String
     * @public
     */
    get issueKeyLabel() {
        let issue = this.issue;
        if (!issue?.issueNumber) {
            return '';
        }
        return issue.projectShortcode ? `${String(issue.projectShortcode).toUpperCase()}-${issue.issueNumber}` : `#${issue.issueNumber}`;
    }

    /**
     * The route models of the full issue page
     *
     * @property pageModels
     * @type Array
     * @public
     */
    get pageModels() {
        return [String(this.issue?.projectShortcode ?? '').toLowerCase(), this.issue?.issueNumber];
    }

    /**
     * The position of the open issue in @order, -1 when it is not in it
     *
     * @property orderIndex
     * @type Number
     * @public
     */
    get orderIndex() {
        let order = toArray(this.args.order).map(String);
        return order.indexOf(this.issueKey);
    }

    /**
     * @property previousId
     * @type String|null
     * @public
     */
    get previousId() {
        let index = this.orderIndex;
        return index > 0 ? String(toArray(this.args.order)[index - 1]) : null;
    }

    /**
     * @property nextId
     * @type String|null
     * @public
     */
    get nextId() {
        let order = toArray(this.args.order);
        let index = this.orderIndex;
        return index >= 0 && index < order.length - 1 ? String(order[index + 1]) : null;
    }

    /**
     * The status options, as FormFields::FieldRelate takes them
     *
     * @property statusOptions
     * @type Array
     * @public
     */
    get statusOptions() {
        return this.statuses.map((status) => ({ value: status.name, label: issueStatusLabel(this.intl, status.name) }));
    }

    /**
     * The active members of the project, people and agents
     *
     * @property assigneeOptions
     * @type Array
     * @public
     */
    get assigneeOptions() {
        return toArray(this.args.members)
            .filter((member) => !member.accountStatus || member.accountStatus === 'active')
            .map((member) => ({ value: String(member.id), label: member.name, isAgent: member.type === 'agent' }));
    }

    /**
     * @property priorityOptions
     * @type Array
     * @public
     */
    get priorityOptions() {
        return new format(this).getList('views.app.issue.lists.priority');
    }

    /**
     * @property milestoneOptions
     * @type Array
     * @public
     */
    get milestoneOptions() {
        return toArray(this.args.milestones).map((milestone) => ({ value: String(milestone.id), label: milestone.name }));
    }

    /**
     * The options of each select field
     *
     * @property options
     * @type Object
     * @public
     */
    get options() {
        return {
            status: this.statusOptions,
            assignee: this.assigneeOptions,
            priority: this.priorityOptions,
            milestone: this.milestoneOptions
        };
    }

    /**
     * Each field's value as it edits it, its chosen option for selects, and whether it may be edited
     *
     * @property fields
     * @type Object
     * @public
     */
    get fields() {
        let issue = this.issue;
        let result = {};
        ['subject', ...QUICK_VIEW_FIELDS].forEach((field) => {
            let value = readField(issue, field);
            let option = toArray(this.options[field]).find((item) => String(item.value) === String(value)) ?? null;
            result[field] = { value, option, editable: Boolean(this.editable[field]), message: this.fieldErrors[field] };
        });
        return result;
    }

    /**
     * The estimate total in minutes: @estimate when the caller knows it
     *
     * @property estimateLabel
     * @type String
     * @public
     */
    get estimateLabel() {
        let minutes = Number(this.args.estimate);
        if (!Number.isFinite(minutes) || minutes <= 0) {
            return '';
        }
        return this.intl.t('components.quickView.duration', { hours: Math.floor(minutes / 60), minutes: minutes % 60 });
    }

    /**
     * The first LINK_LIMIT links, each with whether it is a schedule conflict
     *
     * @property shownLinks
     * @type Array
     * @public
     */
    get shownLinks() {
        return this.links.slice(0, LINK_LIMIT).map((row) => ({ ...row, conflict: isLinkConflict(this.issue, row) }));
    }

    /**
     * How many links are not listed
     *
     * @property moreLinks
     * @type Number
     * @public
     */
    get moreLinks() {
        return Math.max(0, this.links.length - LINK_LIMIT);
    }

    /**
     * Whether any link is a schedule conflict
     *
     * @property hasConflict
     * @type Boolean
     * @public
     */
    get hasConflict() {
        return this.links.some((row) => isLinkConflict(this.issue, row));
    }

    /**
     * Loads the open issue (when only its id is known), then its statuses, links and comments
     *
     * @method load
     * @public
     */
    @action
    async load() {
        let token = ++this.loadToken;
        this.descriptionExpanded = false;
        this.fieldErrors = {};
        this.links = [];
        this.comments = [];
        this.commentTotal = 0;
        this.allComments = false;
        this.commentsLoading = false;
        this.linksLoading = true;

        if (!this.args.issue) {
            if (!this.args.issueId) {
                this.state = 'deleted';
                return;
            }
            this.state = 'loading';
            try {
                let issue = await this.data.loadIssue(this.args.issueId);
                if (!this.isCurrent(token)) {
                    return;
                }
                this.loadedIssue = issue;
                if (!issue) {
                    this.state = 'deleted';
                    return;
                }
            } catch {
                if (this.isCurrent(token)) {
                    this.state = 'error';
                }
                return;
            }
        }

        this.state = 'ready';
        this.loadDetails(token);
    }

    /**
     * Whether a load is still the latest and the panel is still on screen
     *
     * @method isCurrent
     * @param {Number} token
     * @return {Boolean}
     * @private
     */
    isCurrent(token) {
        return token === this.loadToken && !this.isDestroying && !this.isDestroyed;
    }

    /**
     * Loads the statuses, links and comments of the open issue; each fails on its own
     *
     * @method loadDetails
     * @param {Number} token
     * @private
     */
    loadDetails(token) {
        let issue = this.issue;
        this.data.loadStatuses(issue.projectId).then((statuses) => {
            if (this.isCurrent(token)) {
                this.statuses = statuses;
            }
        }).catch(() => {});
        this.data.loadLinks(issue).then((links) => {
            if (this.isCurrent(token)) {
                this.links = links;
            }
        }).catch(() => {}).finally(() => {
            if (this.isCurrent(token)) {
                this.linksLoading = false;
            }
        });
        this.data.loadComments(issue).then(({ comments, total }) => {
            if (this.isCurrent(token)) {
                this.comments = comments;
                this.commentTotal = total;
            }
        }).catch(() => {});
    }

    /**
     * Saves one field at once; a toast confirms with Undo. A failed save reverts the field and shows the error on
     * it (the field stays open).
     *
     * @method saveField
     * @param {String} field
     * @param {String} value
     * @return {Promise}
     * @public
     */
    @action
    async saveField(field, value) {
        let issue = this.issue;
        if (!issue || String(readField(issue, field)) === String(value ?? '')) {
            return;
        }
        if (field === 'subject' && !String(value ?? '').trim()) {
            this.setFieldError(field, this.intl.t('components.quickView.subjectRequired'));
            throw new Error('subject required');
        }
        let snapshot = snapshotField(issue, field);
        applyField(issue, field, value, this.lists);
        try {
            await issue.save();
        } catch (error) {
            restoreField(issue, field, snapshot);
            if (issue === this.issue) {
                this.setFieldError(field, this.intl.t('components.quickView.saveFailed'));
            }
            throw error;
        }
        if (issue === this.issue) {
            this.setFieldError(field, null);
        }
        this.args.onFieldChange?.(field, value);
        let saved = snapshotField(issue, field);
        let undone = false;
        this.toasts.show({
            kind: 'ok',
            text: this.intl.t('components.quickView.saved', { field: this.intl.t(`components.quickView.fields.${field}`) }),
            actionLabel: this.intl.t('components.quickView.undo'),
            onAction: () => {
                if (undone) {
                    return;
                }
                undone = true;
                this.undo(issue, field, snapshot, saved);
            }
        });
    }

    /**
     * The lists applyField looks the chosen record up in
     *
     * @property lists
     * @type Object
     * @private
     */
    get lists() {
        return { statuses: this.statuses, members: this.args.members, milestones: this.args.milestones };
    }

    /**
     * Puts a field back to what it was before a save
     *
     * @method undo
     * @param {Object} issue
     * @param {String} field
     * @param {Object} snapshot What the field was before the save
     * @param {Object} saved What the save wrote; a field edited again since then is left alone
     * @private
     */
    async undo(issue, field, snapshot, saved) {
        let redo = snapshotField(issue, field);
        if (Object.keys(saved).some((key) => String(redo[key] ?? '') !== String(saved[key] ?? '') && redo[key] !== saved[key])) {
            return;
        }
        restoreField(issue, field, snapshot);
        try {
            await issue.save();
            this.args.onFieldChange?.(field, readField(issue, field));
        } catch {
            restoreField(issue, field, redo);
            this.toasts.show({ kind: 'err', text: this.intl.t('components.quickView.undoFailed') });
        }
    }

    /**
     * @method setFieldError
     * @param {String} field
     * @param {String|null} message
     * @private
     */
    setFieldError(field, message) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        this.fieldErrors = { ...this.fieldErrors, [field]: message || undefined };
    }

    /**
     * @method clearFieldError
     * @param {String} field
     * @public
     */
    @action
    clearFieldError(field) {
        this.setFieldError(field, null);
    }

    /**
     * Posts a reply; the comment shows at the top of the latest comments
     *
     * @method saveComment
     * @param {Object} issue
     * @param {String} content
     * @param {Array} mentionedIssues
     * @return {Promise}
     * @public
     */
    @action
    async saveComment(issue, content, mentionedIssues) {
        let comment = await saveIssueComment(this.store, issue, content, mentionedIssues);
        if (!this.isDestroying && !this.isDestroyed && issue === this.issue) {
            this.comments = this.allComments ? [comment, ...this.comments] : [comment, ...this.comments].slice(0, COMMENT_LIMIT);
            this.commentTotal = this.commentTotal + 1;
        }
    }

    /**
     * "All" in the comments heading: loads every comment into the panel instead of leaving for the issue page
     *
     * @method showAllComments
     * @return {Promise}
     * @public
     */
    @action
    async showAllComments() {
        if (this.commentsLoading) {
            return;
        }
        let issue = this.issue;
        let token = this.loadToken;
        this.commentsLoading = true;
        try {
            let { comments, total } = await this.data.loadComments(issue, -1);
            if (this.isCurrent(token)) {
                // a reply posted while loading is not in the result: keep it on top
                let loaded = new Set(comments.map((comment) => comment.id));
                let added = this.comments.filter((comment) => !loaded.has(comment.id));
                this.comments = [...added, ...comments];
                this.commentTotal = Math.max(total, this.comments.length);
                this.allComments = true;
            }
        } catch {
            if (this.isCurrent(token)) {
                this.toasts.show({ kind: 'err', text: this.intl.t('components.quickView.commentsFailed') });
            }
        } finally {
            if (this.isCurrent(token)) {
                this.commentsLoading = false;
            }
        }
    }

    /**
     * Whether the heading offers "All": there are more comments than are shown
     *
     * @property canShowAll
     * @type Boolean
     * @public
     */
    get canShowAll() {
        return !this.allComments && this.commentTotal > this.comments.length;
    }

    /**
     * A select field chose an option: save its value at once
     *
     * @method commitOption
     * @param {Function} commit InlineEditable's commit
     * @param {Object|null} option
     * @return {Promise}
     * @public
     */
    @action
    commitOption(commit, option) {
        return commit(option?.value ?? '');
    }

    /**
     * Opens another issue in the panel
     *
     * @method navigate
     * @param {String|null} id
     * @public
     */
    @action
    navigate(id) {
        if (id) {
            this.args.onNavigate?.(String(id));
        }
    }

    /**
     * The pin button: docks the panel as a column or lets it float again, and remembers the choice
     *
     * @method togglePin
     * @public
     */
    @action
    togglePin() {
        let pinned = !this.isPinned;
        this.storedPinned = pinned;
        savePinned(pinned);
        this.args.onPinChange?.(pinned);
    }

    /**
     * The close button: on phones it goes back to the peek bar, elsewhere it closes the panel
     *
     * @method closeOrBack
     * @public
     */
    @action
    closeOrBack() {
        if (this.isNarrow && this.sheetOpen) {
            this.sheetOpen = false;
            return;
        }
        this.close();
    }

    /**
     * @method close
     * @public
     */
    @action
    close() {
        this.args.onClose?.();
    }

    /**
     * The peek bar: opens the full sheet
     *
     * @method openSheet
     * @public
     */
    @action
    openSheet() {
        this.sheetOpen = true;
    }

    /**
     * @method toggleDescription
     * @public
     */
    @action
    toggleDescription() {
        this.descriptionExpanded = !this.descriptionExpanded;
    }

    /**
     * Esc closes (unless a field took it); ↑ / ↓ walk @order when focus isn't in a field
     *
     * @method handleKeydown
     * @param {KeyboardEvent} event
     * @public
     */
    @action
    handleKeydown(event) {
        if (event.defaultPrevented) {
            return;
        }
        let inField = Boolean(event.target?.closest?.(FIELD_SELECTOR));
        if (event.key === 'Escape') {
            if (inField) {
                return;
            }
            event.preventDefault();
            this.closeOrBack();
        } else if ((event.key === 'ArrowUp' || event.key === 'ArrowDown') && !inField && !event.altKey && !event.ctrlKey && !event.metaKey) {
            let id = event.key === 'ArrowUp' ? this.previousId : this.nextId;
            if (id) {
                event.preventDefault();
                this.navigate(id);
            }
        }
    }

    /**
     * On open: remembers where focus was (the panel's first focus target takes it with {{autofocus}})
     *
     * @method setup
     * @param {HTMLElement} element
     * @public
     */
    @action
    setup(element) {
        let active = document.activeElement;
        this.returnFocus = active && active !== document.body ? active : null;
        this.rootElement = element;
    }

    /**
     * Listens for Esc and the arrow keys on the panel (it renders outside the root on phones)
     *
     * @property keyboard
     * @type Modifier
     * @public
     */
    keyboard = modifier((element) => {
        element.addEventListener('keydown', this.handleKeydown);
        return () => element.removeEventListener('keydown', this.handleKeydown);
    });

    /**
     * Another issue was opened in the panel
     *
     * @method issueChanged
     * @public
     */
    @action
    issueChanged() {
        this.load();
    }

    willDestroy() {
        super.willDestroy(...arguments);
        this.loadToken++;
        if (this.returnFocus?.isConnected) {
            this.returnFocus.focus({ preventScroll: true });
        }
    }
}
