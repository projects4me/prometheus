/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { Extension, textblockTypeInputRule } from '@tiptap/core';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import { buildWaiter } from '@ember/test-waiters';
import { renderMermaid } from 'prometheus/utils/docs/mermaid';
import { setButtonContent, uiButton, uiCallout } from 'prometheus/utils/docs/node-view-ui';

/**
 * How the Docs editor shows the Deltos diagram block: a node view that draws the diagram from its Mermaid source,
 * with a toggle to edit the source; the `insertDiagram` command; and the ```` ```mermaid ```` fence that turns a
 * line into a diagram block.
 *
 * @class DocsDiagramView
 * @namespace Prometheus.Utils
 * @public
 */

const renderWaiter = buildWaiter('docs/diagram-view:render');

/** How long the source must rest before an edited diagram is drawn again, in ms. */
const RENDER_DELAY = 300;

/**
 * The node view of one diagram block. The source is the block's text (the editable content DOM, shown while the
 * source is edited or the diagram can't be drawn); the preview is the drawn SVG, or the render error in place.
 * Whether the source shows is this view's own state: it is not stored in the doc and other people don't see it.
 *
 * @class DiagramView
 * @namespace Prometheus.Utils
 * @public
 */
export class DiagramView {
  /**
   * @constructor
   * @param {Object} props Tiptap's node view props (`node`, `editor`, `getPos`)
   * @param {Object} context `{ intl, render, renderDelay }`; `render(source)` resolves to the SVG markup to show
   */
  constructor({ node, editor, getPos }, context) {
    this.node = node;
    this.editor = editor;
    this.getPos = getPos;
    this.context = context;
    this.renders = 0;
    this.drawn = null;
    this.pending = null;
    this.editable = editor.isEditable;
    this.editing = this.editable && node.textContent.trim() === '';
    this.build();
    this.onSelectionUpdate = () => this.openOnCaret();
    editor.on('selectionUpdate', this.onSelectionUpdate);
    this.onEditorUpdate = () => this.syncEditable();
    editor.on('update', this.onEditorUpdate);
    this.show();
    this.schedule(0);
  }

  /**
   * Builds the DOM: the bar with the toggle, the preview and the source (the content DOM).
   *
   * @method build
   * @return {void}
   * @private
   */
  build() {
    let dom = document.createElement('div');
    dom.className = 'docs-diagram';
    dom.setAttribute('data-test-docs-diagram', '');
    let bar = document.createElement('div');
    bar.className = 'docs-diagram__bar';
    bar.contentEditable = 'false';
    this.toggle = uiButton({
      variant: 'ghost',
      label: '',
      onClick: () => this.setEditing(!this.editing),
    });
    this.toggle.setAttribute('data-test-docs-diagram-toggle', '');
    bar.append(this.toggle);
    let preview = document.createElement('div');
    preview.className = 'docs-diagram__preview';
    preview.contentEditable = 'false';
    preview.setAttribute('data-test-docs-diagram-preview', '');
    let source = document.createElement('pre');
    source.className = 'docs-diagram__source';
    source.spellcheck = false;
    source.setAttribute('data-test-docs-diagram-source', '');
    dom.append(bar, preview, source);
    this.dom = dom;
    this.bar = bar;
    this.preview = preview;
    this.contentDOM = source;
  }

  /**
   * The diagram's source text.
   *
   * @property source
   * @type String
   * @private
   */
  get source() {
    return this.node.textContent;
  }

  /**
   * Shows the current mode: the toggle's label, and the source while it is edited.
   *
   * @method show
   * @return {void}
   * @private
   */
  show() {
    let t = (key) => this.context.intl.t(`components.docs.diagram.${key}`);
    this.dom.setAttribute('data-mode', this.editing ? 'edit' : 'view');
    setButtonContent(
      this.toggle,
      this.editing ? { icon: 'eye', label: t('showDiagram') } : { icon: 'code', label: t('editSource') },
    );
    this.toggle.setAttribute('aria-pressed', this.editing ? 'true' : 'false');
  }

  /**
   * Follows the editor going read-only or editable after the view was built: a read-only editor shows only the
   * diagram (it has no toggle), and an empty diagram opens its source again once the editor is editable.
   *
   * @method syncEditable
   * @return {void}
   * @private
   */
  syncEditable() {
    let editable = this.editor.isEditable;
    if (editable === this.editable) {
      return;
    }
    this.editable = editable;
    this.editing = editable && this.source.trim() === '';
    this.show();
  }

  /**
   * Opens or closes the source. Opening puts the caret at the end of the source; closing moves it after the block,
   * so nobody types into a source they can't see.
   *
   * @method setEditing
   * @param {Boolean} editing
   * @return {void}
   * @public
   */
  setEditing(editing) {
    let pos = this.getPos();
    if (typeof pos !== 'number' || !this.editor.isEditable) {
      return;
    }
    this.editing = editing;
    this.show();
    let node = this.node;
    this.editor
      .chain()
      .focus()
      .command(({ tr }) => {
        if (editing) {
          tr.setSelection(TextSelection.create(tr.doc, pos + 1 + node.content.size));
          return true;
        }
        let after = TextSelection.near(tr.doc.resolve(pos + node.nodeSize), 1);
        // nothing to type into after the block: select the block itself
        let inside = after.from > pos && after.to < pos + node.nodeSize;
        tr.setSelection(inside ? NodeSelection.create(tr.doc, pos) : after);
        return true;
      })
      .run();
  }

  /**
   * Opens the source when the caret moves into this block (with the arrow keys, say) while only the diagram shows.
   *
   * @method openOnCaret
   * @return {void}
   * @private
   */
  openOnCaret() {
    if (this.editing || !this.editor.isEditable) {
      return;
    }
    let pos = this.getPos();
    let { from, to } = this.editor.state.selection;
    if (typeof pos === 'number' && from > pos && to < pos + this.node.nodeSize) {
      this.editing = true;
      this.show();
    }
  }

  /**
   * Draws the diagram after `delay` ms, unless the source is what is already drawn. A newer call replaces a waiting
   * one, so typing draws once the source rests.
   *
   * @method schedule
   * @param {Number} delay
   * @return {void}
   * @private
   */
  schedule(delay) {
    this.cancel();
    if (this.source === this.drawn) {
      return;
    }
    let token = renderWaiter.beginAsync();
    let timer = setTimeout(() => {
      this.pending = null;
      this.draw().finally(() => renderWaiter.endAsync(token));
    }, delay);
    this.pending = { timer, token };
  }

  /**
   * Cancels a waiting draw.
   *
   * @method cancel
   * @return {void}
   * @private
   */
  cancel() {
    if (this.pending) {
      clearTimeout(this.pending.timer);
      renderWaiter.endAsync(this.pending.token);
      this.pending = null;
    }
  }

  /**
   * Draws the current source into the preview: the SVG, a note for an empty source, or the error. A result that
   * arrives after a newer draw started is dropped.
   *
   * @method draw
   * @return {Promise}
   * @private
   */
  async draw() {
    let source = this.source;
    let run = ++this.renders;
    this.drawn = source;
    let t = (key, values) => this.context.intl.t(`components.docs.diagram.${key}`, values);
    if (source.trim() === '') {
      this.showResult(null, this.message(t('empty')));
      return;
    }
    this.preview.setAttribute('aria-busy', 'true');
    try {
      let svg = await this.context.render(source);
      if (run === this.renders && !this.destroyed) {
        // sanitized by the renderer (utils/docs/mermaid.js)
        let figure = document.createElement('div');
        figure.className = 'docs-diagram__figure';
        figure.setAttribute('role', 'img');
        figure.setAttribute('aria-label', t('label'));
        figure.innerHTML = svg;
        this.showResult(null, figure);
      }
    } catch (error) {
      if (run === this.renders && !this.destroyed) {
        // not drawn: the next update or toggle tries again (a failed Mermaid load is retried too)
        this.drawn = null;
        let reason = String(error?.message ?? error ?? '').trim();
        this.showResult(reason, uiCallout('danger', t('error', { reason })));
      }
    }
  }

  /**
   * Puts a draw's result in the preview; the source shows with an error, so it can be fixed.
   *
   * @method showResult
   * @param {String|null} error
   * @param {HTMLElement} element
   * @return {void}
   * @private
   */
  showResult(error, element) {
    this.preview.removeAttribute('aria-busy');
    this.dom.toggleAttribute('data-error', error !== null);
    this.preview.replaceChildren(element);
  }

  /**
   * A muted note in the preview.
   *
   * @method message
   * @param {String} text
   * @return {HTMLElement}
   * @private
   */
  message(text) {
    let note = document.createElement('p');
    note.className = 'docs-diagram__note';
    note.textContent = text;
    return note;
  }

  /**
   * ProseMirror: the block changed (an edit, here or from someone else); draw it again once the source rests.
   *
   * @method update
   * @param {Node} node
   * @return {Boolean}
   * @public
   */
  update(node) {
    if (node.type !== this.node.type) {
      return false;
    }
    this.node = node;
    this.schedule(this.context.renderDelay ?? RENDER_DELAY);
    return true;
  }

  /**
   * ProseMirror: only changes inside the source are edits; the bar and the preview are this view's own.
   *
   * @method ignoreMutation
   * @param {MutationRecord} mutation
   * @return {Boolean}
   * @public
   */
  ignoreMutation(mutation) {
    if (mutation.type === 'selection') {
      return false;
    }
    return !this.contentDOM.contains(mutation.target);
  }

  /**
   * ProseMirror: events in the bar and the preview are this view's, not the editor's.
   *
   * @method stopEvent
   * @param {Event} event
   * @return {Boolean}
   * @public
   */
  stopEvent(event) {
    return this.bar.contains(event.target) || this.preview.contains(event.target);
  }

  /**
   * ProseMirror: the block left the doc.
   *
   * @method destroy
   * @return {void}
   * @public
   */
  destroy() {
    this.destroyed = true;
    this.cancel();
    this.editor.off('selectionUpdate', this.onSelectionUpdate);
    this.editor.off('update', this.onEditorUpdate);
  }
}

/**
 * Turns a line holding only ```` ```mermaid ```` (or `~~~mermaid`), then a space or Enter, into a diagram block.
 * Its priority puts it ahead of the code block's fence rule, which would otherwise take any ```` ```lang ````.
 *
 * @property DiagramFence
 * @type Extension
 * @public
 */
export const DiagramFence = Extension.create({
  name: 'diagramFence',
  priority: 1000,

  addInputRules() {
    return [
      textblockTypeInputRule({
        find: /^(?:```|~~~)mermaid[\s\n]$/i,
        type: this.editor.schema.nodes.diagram,
      }),
    ];
  },
});

/**
 * Gives the Deltos diagram block its node view and the `insertDiagram` command: an empty line becomes a diagram
 * block, otherwise one is added after the current block; the caret goes into its source.
 *
 * @method withDiagramView
 * @param {Node} node The Deltos diagram node
 * @param {Object} context See `DiagramView`
 * @return {Node}
 * @public
 */
export function withDiagramView(node, context) {
  return node.extend({
    addNodeView() {
      return (props) => new DiagramView(props, context);
    },

    addCommands() {
      return {
        insertDiagram:
          () =>
          ({ state, chain }) => {
            let { $from } = state.selection;
            if ($from.depth > 0 && $from.parent.isTextblock && $from.parent.content.size === 0) {
              return chain().setNode(this.name).run();
            }
            let after = $from.depth > 0 ? $from.after($from.depth) : state.selection.to;
            return chain()
              .insertContentAt(after, { type: this.name })
              .setTextSelection(after + 1)
              .run();
          },
      };
    },
  });
}

/**
 * Replaces the Deltos diagram block with the one the editor shows (`withDiagramView`) and adds the fence rule.
 *
 * @method diagramExtensions
 * @param {Array<Extension>} extensions The editor extensions
 * @param {Object} context `{ intl, render?, renderDelay? }`; `render` defaults to Mermaid (`utils/docs/mermaid.js`)
 * @return {Array<Extension>}
 * @public
 */
export function diagramExtensions(extensions, context) {
  let full = { render: renderMermaid, ...context };
  return [
    ...extensions.map((extension) =>
      extension.name === 'diagram' ? withDiagramView(extension, full) : extension,
    ),
    DiagramFence,
  ];
}
