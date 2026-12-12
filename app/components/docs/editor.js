/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { tracked } from '@glimmer/tracking';
import { Editor } from '@tiptap/core';
import { selectionBlockIds } from 'prometheus/utils/docs/selection-blocks';
import { isForeignSuggestion } from 'prometheus/utils/docs/owner-only';
import { countSuggestions } from 'prometheus/utils/docs/count-suggestions';
import { countNotes } from 'prometheus/utils/docs/review-notes';
import { docEditorExtensions } from 'prometheus/utils/docs/editor-extensions';
import {
  acceptSuggestion,
  editSuggestion,
  rejectSuggestion,
} from 'prometheus/utils/docs/suggestion-commands';

/** The marked text of an inline suggestion */
const MARK_SELECTOR = 'ins[data-suggestion-id], del[data-suggestion-id]';

/**
 * The Docs editor: Tiptap on the Deltos schema, bound to the doc's Y.Doc.
 * Edits go into the Y.Doc, the collab provider syncs them and the collab
 * server saves them; there is no Save button. It shows the content only and
 * takes whether it may be edited from its caller.
 *
 * Arguments:
 * - `@ydoc` (Y.Doc) the doc's Y.Doc, already synced; another Y.Doc builds
 *   the editor anew on it
 * - `@editable` (Boolean) whether the person may edit; otherwise read-only. Only an editable editor shows the
 *   format toolbar (`Docs::EditorToolbar`) and lets the person decide Clio's suggestions
 * - `@clioOff` (Boolean, optional) the doc's AI mode is off: Ask Clio and Review are disabled, and an open Ask popover closes
 * - `@docId` and `@projectId` (String) the doc Ask Clio and Review make requests on
 * - `@onSuggestionRejected` (Function, optional) called with `(suggestionId, reason)` after a person rejects a
 *   suggestion; `reason` is '' when none was given (Stop gives none)
 * - `@onNoteSelect` (Function, optional) called with a note id when the person clicks a note's quoted text
 * - `@onShowNotes` (Function, optional) opens the Review notes list, from a finished Review's chip
 * - `@noteFocus` (Object, optional) `{ id }`: puts that note's block in view; a new object puts it in view again
 *
 * @class DocsEditorComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsEditorComponent extends Component {
  /**
   * The intl service, for the editor's label.
   *
   * @property intl
   * @type Ember.Service
   * @for DocsEditorComponent
   * @private
   */
  @service intl;

  /**
   * The store, to name the users a suggestion mentions.
   *
   * @property store
   * @type Ember.Service
   * @for DocsEditorComponent
   * @private
   */
  @service store;

  /**
   * Creates the Docassist requests of Ask Clio and Review.
   *
   * @property docassist
   * @type Ember.Service
   * @for DocsEditorComponent
   * @private
   */
  @service docassist;

  /**
   * Tracks my open Clio requests on the doc, for the status chips.
   *
   * @property docAssist
   * @type Ember.Service
   * @for DocsEditorComponent
   * @private
   */
  @service docAssist;

  /**
   * The doc's review notes, for the notes count of a Review's chip.
   *
   * @property docNotes
   * @type Ember.Service
   * @for DocsEditorComponent
   * @private
   */
  @service docNotes;

  /**
   * The signed-in user, who alone decides the ownerOnly suggestions made for them.
   *
   * @property currentUser
   * @type Ember.Service
   * @for DocsEditorComponent
   * @private
   */
  @service currentUser;

  /**
   * Renewed on every transaction, so the suggestion counts of the chips follow the doc.
   *
   * @property revision
   * @type Number
   * @for DocsEditorComponent
   * @private
   */
  @tracked revision = 0;

  /**
   * The Tiptap editor, or null before the element is inserted and after
   * teardown.
   *
   * @property editor
   * @type Editor|null
   * @for DocsEditorComponent
   * @private
   */
  editor = null;

  /**
   * Which formats apply at the cursor, for the toolbar; renewed on every transaction.
   *
   * @property active
   * @type Object
   * @for DocsEditorComponent
   * @private
   */
  @tracked active = {};

  /**
   * The link modal's state: `{ current }` (the link at the cursor, or '') while it is open, otherwise null.
   *
   * @property linkHref
   * @type Object|null
   * @for DocsEditorComponent
   * @private
   */
  @tracked linkHref = null;

  /**
   * The inline suggestion whose Accept / Reject popover is open: `{ id, anchor, focus }`, otherwise null.
   *
   * @property popover
   * @type Object|null
   * @for DocsEditorComponent
   * @private
   */
  @tracked popover = null;

  /**
   * The suggestion id the reject dialog is open for, otherwise null.
   *
   * @property rejecting
   * @type String|null
   * @for DocsEditorComponent
   * @private
   */
  @tracked rejecting = null;

  /**
   * The Ask Clio popover's state, `{ anchor, blockIds }` while it is open, otherwise null.
   *
   * @property asking
   * @type Object|null
   * @for DocsEditorComponent
   * @private
   */
  @tracked asking = null;
  pending = false;

  /**
   * The readable message of the last refused Clio request, shown at the buttons.
   *
   * @property refusal
   * @type String
   * @for DocsEditorComponent
   * @private
   */
  @tracked refusal = '';

  /**
   * The element the editor renders into, kept to build the editor anew for
   * another `@ydoc`.
   *
   * @property element
   * @type HTMLElement|null
   * @for DocsEditorComponent
   * @private
   */
  element = null;

  /**
   * Creates the editor in the element.
   *
   * @method setup
   * @param {HTMLElement} element
   * @return {void}
   * @public
   */
  @action
  setup(element) {
    this.element = element;
    this.docAssist.watch(this.args.docId);
    element.addEventListener('click', this.onMarkEvent);
    element.addEventListener('focusin', this.onMarkEvent);
    this.build(this.args.ydoc);
  }

  /**
   * Follows a change of `@ydoc`: the editor is bound to one Y.Doc, so it is
   * destroyed and built anew on the other one.
   *
   * @method setYDoc
   * @param {Y.Doc} ydoc
   * @return {void}
   * @public
   */
  @action
  setYDoc(ydoc) {
    this.teardown();
    this.build(ydoc);
  }

  /**
   * Builds the Tiptap editor on the Y.Doc in the element.
   *
   * @method build
   * @param {Y.Doc} ydoc
   * @return {void}
   * @private
   */
  build(ydoc) {
    if (this.isDestroying || this.isDestroyed || !this.element || !ydoc) {
      return;
    }
    this.editor = new Editor({
      element: this.element,
      extensions: docEditorExtensions(ydoc, {
        intl: this.intl,
        resolveName: (id) => this.store.peekRecord('user', id)?.name ?? '',
        decide: (kind, id) => this.decide(kind, id),
        currentUserId: () => this.currentUser.user?.id,
      }, {
        onSelect: (id) => this.args.onNoteSelect?.(id),
      }),
      editable: this.args.editable === true,
      editorProps: {
        attributes: {
          class: 'docs-editor__content',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': this.intl.t('views.app.docs.doc.editor.label'),
        },
      },
      onTransaction: () => {
        this.refreshActive();
        this.dropStalePopover();
        this.bumpRevision();
      },
    });
    this.refreshActive();
  }

  /**
   * Reads which formats apply at the cursor.
   *
   * @method refreshActive
   * @return {void}
   * @private
   */
  refreshActive() {
    let editor = this.editor;
    if (this.isDestroying || this.isDestroyed || !editor || editor.isDestroyed) {
      return;
    }
    // The modifiers run while the template renders, where a tracked value already read cannot be set
    let active = {
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      heading1: editor.isActive('heading', { level: 1 }),
      heading2: editor.isActive('heading', { level: 2 }),
      heading3: editor.isActive('heading', { level: 3 }),
      bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'),
      taskList: editor.isActive('taskList'),
      link: editor.isActive('link'),
      table: editor.isActive('table'),
      codeBlock: editor.isActive('codeBlock'),
      diagram: editor.isActive('diagram'),
    };
    Promise.resolve().then(() => {
      if (!this.isDestroying && !this.isDestroyed) {
        this.active = active;
      }
    });
  }

  /**
   * Opens the Ask Clio popover for the blocks the selection touches (none: the whole doc).
   *
   * @method openAsk
   * @param {HTMLElement} anchor The Ask Clio button
   * @return {void}
   * @public
   */
  @action
  openAsk(anchor) {
    let editor = this.editor;
    if (!editor || editor.isDestroyed || this.args.clioOff) {
      return;
    }
    this.refusal = '';
    let { doc, selection } = editor.state;
    this.asking = { anchor, blockIds: selectionBlockIds(doc, selection.from, selection.to) };
  }

  @action
  clioOffChanged(off) {
    if (off) {
      this.asking = null;
    }
  }

  @action
  closeAsk() {
    this.asking = null;
  }

  /**
   * Sends Ask Clio with the selection captured when the popover opened.
   *
   * @method sendAsk
   * @param {String} prompt
   * @return {Promise<Boolean>} whether Gaia accepted the request; a refusal shows at the buttons
   * @public
   */
  @action
  sendAsk(prompt) {
    return this.send({ kind: 'ask', prompt, blockIds: this.asking?.blockIds ?? [] });
  }

  /**
   * Asks Clio to review the whole doc.
   *
   * @method review
   * @return {Promise<Boolean>}
   * @public
   */
  @action
  review() {
    if (this.args.clioOff) {
      return false;
    }
    this.refusal = '';
    return this.send({ kind: 'review' });
  }

  /**
   * The status chips of my Clio requests: each request with the suggestions in the doc that came from it.
   *
   * @property assistChips
   * @type Array
   * @for DocsEditorComponent
   * @public
   */
  get assistChips() {
    void this.revision;
    let doc = this.editor?.state?.doc;
    let notes = this.docNotes.notes;
    return this.docAssist.requests.map((request) => ({
      request,
      suggestions: doc && request.kind === 'review' ? countSuggestions(doc, request.id) : 0,
      notes: request.kind === 'review' ? countNotes(notes, request.id) : 0,
    }));
  }

  /**
   * Renews `revision` after the current render: a transaction can run while the toolbar renders.
   *
   * @method bumpRevision
   * @private
   */
  bumpRevision() {
    if (this.bumping) {
      return;
    }
    this.bumping = true;
    queueMicrotask(() => {
      this.bumping = false;
      if (!(isDestroying(this) || isDestroyed(this))) {
        this.revision++;
      }
    });
  }

  @action
  dismissRefusal() {
    this.refusal = '';
  }

  async send(options) {
    if (this.pending) {
      return false;
    }
    this.pending = true;
    this.refusal = '';
    try {
      let result = await this.docassist.request({
        docId: this.args.docId,
        projectId: this.args.projectId,
        ...options,
      });
      if (result.ok) {
        if (!(isDestroying(this) || isDestroyed(this))) {
          this.docAssist.add(result.record);
        }
      } else if (!(isDestroying(this) || isDestroyed(this))) {
        this.asking = null;
        this.refusal = result.message;
      }
      return result.ok;
    } finally {
      this.pending = false;
    }
  }

  /**
   * Runs a toolbar command on the editor; Link opens the link modal.
   *
   * @method command
   * @param {String} name The command: a format name, or `heading` with the level
   * @param {Number} [level] The heading level
   * @return {void}
   * @public
   */
  @action
  command(name, level) {
    let editor = this.editor;
    if (!editor || editor.isDestroyed || !editor.isEditable) {
      return;
    }
    let chain = editor.chain().focus();
    switch (name) {
      case 'bold':
        chain.toggleBold().run();
        break;
      case 'italic':
        chain.toggleItalic().run();
        break;
      case 'heading':
        chain.toggleHeading({ level }).run();
        break;
      case 'bulletList':
        chain.toggleBulletList().run();
        break;
      case 'orderedList':
        chain.toggleOrderedList().run();
        break;
      case 'taskList':
        chain.toggleTaskList().run();
        break;
      case 'codeBlock':
        chain.toggleCodeBlock().run();
        break;
      case 'diagram':
        chain.insertDiagram().run();
        break;
      case 'table':
        chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
        break;
      case 'link':
        this.linkHref = { current: editor.getAttributes('link').href ?? '' };
        break;
    }
  }

  /**
   * Sets the link on the selection.
   *
   * @method setLink
   * @param {String} url
   * @return {void}
   * @public
   */
  @action
  setLink(url) {
    let editor = this.editor;
    if (!editor || editor.isDestroyed || !editor.isEditable) {
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  }

  /**
   * Removes the link at the cursor.
   *
   * @method removeLink
   * @return {void}
   * @public
   */
  @action
  removeLink() {
    let editor = this.editor;
    if (!editor || editor.isDestroyed || !editor.isEditable) {
      return;
    }
    editor.chain().focus().extendMarkRange('link').unsetLink().run();
  }

  /**
   * The link modal closed.
   *
   * @method closeLink
   * @return {void}
   * @public
   */
  @action
  closeLink() {
    if (!this.isDestroying && !this.isDestroyed) {
      this.linkHref = null;
    }
  }

  /**
   * Whether the person may decide suggestions now: the editor exists and is editable.
   *
   * @property canDecide
   * @type Boolean
   * @for DocsEditorComponent
   * @private
   */
  get canDecide() {
    let editor = this.editor;
    return Boolean(editor && !editor.isDestroyed && editor.isEditable);
  }

  /**
   * Runs a suggestion action: `accept`, `edit` (accept and put the cursor at the start), `reject` (asks for an
   * optional reason first) or `stop` (rejects a streaming block at once).
   *
   * @method decide
   * @param {String} kind
   * @param {String} id The suggestion id
   * @return {void}
   * @public
   */
  @action
  decide(kind, id) {
    if (!this.canDecide || !id) {
      return;
    }
    this.closePopover();
    let editor = this.editor;
    switch (kind) {
      case 'accept':
        editor.commands.command(({ state, dispatch }) =>
          acceptSuggestion(id)(state, dispatch),
        );
        break;
      case 'edit':
        if (
          editor.commands.command(({ state, dispatch }) =>
            editSuggestion(id)(state, dispatch),
          )
        ) {
          editor.commands.focus();
        }
        break;
      case 'reject':
        this.rejecting = id;
        break;
      case 'stop':
        this.reject(id, '');
        break;
    }
  }

  /**
   * Rejects the suggestion and hands the reason on.
   *
   * @method reject
   * @param {String} id
   * @param {String} reason
   * @return {void}
   * @private
   */
  reject(id, reason) {
    if (!this.canDecide) {
      return;
    }
    let rejected = this.editor.commands.command(({ state, dispatch }) =>
      rejectSuggestion(id)(state, dispatch),
    );
    if (rejected) {
      this.args.onSuggestionRejected?.(id, reason);
    }
  }

  /**
   * The reject dialog confirmed.
   *
   * @method confirmReject
   * @param {String} reason
   * @return {void}
   * @public
   */
  @action
  confirmReject(reason) {
    if (this.rejecting) {
      this.reject(this.rejecting, reason);
    }
  }

  /**
   * The reject dialog closed.
   *
   * @method closeReject
   * @return {void}
   * @public
   */
  @action
  closeReject() {
    if (!this.isDestroying && !this.isDestroyed && this.rejecting) {
      this.rejecting = null;
    }
  }

  /**
   * A click on or focus of marked text opens its Accept / Reject popover; focus by keyboard moves into it.
   *
   * @method onMarkEvent
   * @param {Event} event
   * @return {void}
   * @private
   */
  onMarkEvent = (event) => {
    if (this.isDestroying || this.isDestroyed || !this.canDecide) {
      return;
    }
    let anchor = event.target?.closest?.(MARK_SELECTOR);
    if (!anchor || !this.element?.contains(anchor)) {
      return;
    }
    // somebody else's proactive suggestion has no buttons
    if (
      isForeignSuggestion(
        {
          ownerOnly: anchor.getAttribute('data-owner-only') === 'true',
          actedFor: anchor.getAttribute('data-suggestion-actedfor'),
        },
        this.currentUser.user?.id,
      )
    ) {
      return;
    }
    if (this.popover?.anchor === anchor) {
      return;
    }
    this.popover = {
      id: anchor.getAttribute('data-suggestion-id'),
      anchor,
      focus: event.type === 'focusin' && anchor.matches(':focus-visible'),
    };
  };

  /**
   * Closes the popover when its marked text left the doc (decided, or changed by someone else).
   *
   * @method dropStalePopover
   * @return {void}
   * @private
   */
  dropStalePopover() {
    if (this.popover && !this.popover.anchor.isConnected) {
      Promise.resolve().then(() => this.closePopover());
    }
  }

  /**
   * Accept in the popover.
   *
   * @method acceptFromPopover
   * @return {void}
   * @public
   */
  @action
  acceptFromPopover() {
    if (this.popover) {
      this.decide('accept', this.popover.id);
    }
  }

  /**
   * Reject in the popover.
   *
   * @method rejectFromPopover
   * @return {void}
   * @public
   */
  @action
  rejectFromPopover() {
    if (this.popover) {
      this.decide('reject', this.popover.id);
    }
  }

  /**
   * Closes the popover.
   *
   * @method closePopover
   * @return {void}
   * @public
   */
  @action
  closePopover() {
    if (!this.isDestroying && !this.isDestroyed && this.popover) {
      this.popover = null;
    }
  }

  /**
   * Follows a change of `@noteFocus`: the block of the note scrolls into view.
   *
   * @method focusNote
   * @param {Object|null} focus `{ id }`
   * @return {void}
   * @public
   */
  @action
  focusNote(focus) {
    if (!focus?.id || !this.element) {
      return;
    }
    let block = [...this.element.querySelectorAll('[data-note-ids]')].find((element) =>
      element.getAttribute('data-note-ids').split(' ').includes(focus.id),
    );
    block?.scrollIntoView({ block: 'center' });
  }

  /**
   * Follows a change of `@editable`.
   *
   * @method setEditable
   * @param {Boolean} editable
   * @return {void}
   * @public
   */
  @action
  setEditable(editable) {
    if (this.editor && !this.editor.isDestroyed) {
      this.editor.setEditable(editable === true);
    }
    if (editable !== true) {
      this.closePopover();
      this.closeReject();
    }
  }

  /**
   * Destroys the editor, if there is one.
   *
   * @method teardown
   * @return {void}
   * @private
   */
  teardown() {
    let editor = this.editor;
    this.editor = null;
    editor?.destroy();
  }

  willDestroy() {
    super.willDestroy(...arguments);
    this.teardown();
    this.docAssist.unwatch();
    this.element?.removeEventListener('click', this.onMarkEvent);
    this.element?.removeEventListener('focusin', this.onMarkEvent);
    this.element = null;
  }
}
