/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { Editor } from '@tiptap/core';
import { docEditorExtensions } from 'prometheus/utils/docs/editor-extensions';

/**
 * The Docs editor: Tiptap on the Deltos schema, bound to the doc's Y.Doc.
 * Edits go into the Y.Doc, the collab provider syncs them and the collab
 * server saves them; there is no Save button. It shows the content only and
 * takes whether it may be edited from its caller.
 *
 * Arguments:
 * - `@ydoc` (Y.Doc) the doc's Y.Doc, already synced; another Y.Doc builds
 *   the editor anew on it
 * - `@editable` (Boolean) whether the person may edit; otherwise read-only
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
      extensions: docEditorExtensions(ydoc),
      editable: this.args.editable === true,
      editorProps: {
        attributes: {
          class: 'docs-editor__content',
          role: 'textbox',
          'aria-multiline': 'true',
          'aria-label': this.intl.t('views.app.docs.doc.editor.label'),
        },
      },
    });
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
  }

  /**
   * Destroys the editor, if there is one.
   *
   * @method teardown
   * @return {void}
   * @private
   */
  teardown() {
    this.editor?.destroy();
    this.editor = null;
  }

  willDestroy() {
    super.willDestroy(...arguments);
    this.teardown();
    this.element = null;
  }
}
