/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { isForeignSuggestion } from 'prometheus/utils/docs/owner-only';

/**
 * How the Docs editor shows Clio's suggestions (contract §2.2 and §2.3): the two suggestion marks get a hover and
 * focus label (who suggested it and for whom), and the proposed block gets a node view (a card with a header, the
 * content, the reason and a slot for the actions). The Deltos schema keeps the HTML; this only adds the view.
 */

/**
 * Who suggested and who asked, in words.
 *
 * @method suggestionAuthors
 * @param {Object} attrs The suggestion attributes (`authorId`, `actedFor`)
 * @param {Object} context `{ intl, resolveName }`; `resolveName(userId)` returns a user's name or ''
 * @return {{author: String, asker: String}} `asker` is '' when no one is named
 * @public
 */
export function suggestionAuthors(attrs, { intl, resolveName }) {
  let author =
    (attrs.authorId && resolveName(attrs.authorId)) ||
    intl.t('components.docs.suggestion.clio');
  let asker = (attrs.actedFor && resolveName(attrs.actedFor)) || '';
  return { author, asker };
}

/**
 * Whether the suggestion is somebody else's proactive suggestion: the person only reads it.
 *
 * @method isForeign
 * @param {Object} attrs
 * @param {Object} context `{ currentUserId }`
 * @return {Boolean}
 * @private
 */
function isForeign(attrs, context) {
  return isForeignSuggestion(attrs, context.currentUserId?.());
}

/**
 * The muted line of a suggestion the person may only read, e.g. "Suggested for Hammad Hassan.".
 *
 * @method suggestedFor
 * @param {Object} attrs
 * @param {Object} context `{ intl, resolveName }`
 * @return {String}
 * @private
 */
function suggestedFor(attrs, context) {
  let name =
    context.resolveName(attrs.actedFor) ||
    context.intl.t('components.docs.suggestion.someone');
  return context.intl.t('components.docs.suggestion.suggestedFor', { name });
}

/**
 * The hover and focus text of a suggestion mark: "Clio suggested adding this. Asked by Sam".
 *
 * @method markLabel
 * @param {String} kind `insert` or `delete`
 * @param {Object} attrs
 * @param {Object} context
 * @return {String}
 * @public
 */
export function markLabel(kind, attrs, context) {
  let { author, asker } = suggestionAuthors(attrs, context);
  let key = kind === 'insert' ? 'markInsert' : 'markDelete';
  let label = context.intl.t(`components.docs.suggestion.${key}`, { author });
  if (isForeign(attrs, context)) {
    return `${label} ${suggestedFor(attrs, context)}`;
  }
  return asker
    ? `${label} ${context.intl.t('components.docs.suggestion.askedBy', { asker })}`
    : label;
}

/**
 * The header text of a proposed block.
 *
 * @method blockHeader
 * @param {Object} attrs `op`, `streaming`, `authorId`
 * @param {Object} context
 * @return {String}
 * @public
 */
export function blockHeader(attrs, context) {
  let { author } = suggestionAuthors(attrs, context);
  let key =
    attrs.streaming === true
      ? 'blockStreaming'
      : attrs.op === 'delete'
        ? 'blockDelete'
        : 'blockInsert';
  return context.intl.t(`components.docs.suggestion.${key}`, { author });
}

/**
 * Adds the hover and focus label to a suggestion mark.
 *
 * @method withMarkLabel
 * @param {Mark} mark The Deltos mark
 * @param {String} kind `insert` or `delete`
 * @param {Object} context
 * @return {Mark}
 * @private
 */
function withMarkLabel(mark, kind, context) {
  let render = mark.config.renderHTML;
  return mark.extend({
    renderHTML(props) {
      let [tag, attributes] = render.call(this, props);
      return [
        tag,
        {
          ...attributes,
          title: markLabel(kind, props.mark.attrs, context),
          tabindex: '0',
        },
        0,
      ];
    },
  });
}

/**
 * The actions a proposed block offers: Stop while it streams, otherwise Accept, Edit (insert only) and Reject.
 *
 * @method blockActions
 * @param {Object} attrs The proposed block attributes (`op`, `streaming`)
 * @return {Array<String>} `accept`, `edit`, `reject` or `stop`
 * @public
 */
export function blockActions(attrs) {
  if (attrs.streaming === true) {
    return ['stop'];
  }
  return attrs.op === 'delete'
    ? ['accept', 'reject']
    : ['accept', 'edit', 'reject'];
}

const ACTION_VARIANTS = {
  accept: 'primary',
  edit: 'default',
  reject: 'default',
  stop: 'danger',
};

/**
 * One action button of a proposed block, with `AppUi::Button`'s markup (the card is ProseMirror DOM, not a
 * template). The click goes to `context.decide(kind, id)`.
 *
 * @method actionButton
 * @param {String} kind `accept`, `edit`, `reject` or `stop`
 * @param {String} id The suggestion id
 * @param {Object} context
 * @return {HTMLButtonElement}
 * @private
 */
function actionButton(kind, id, context) {
  let button = document.createElement('button');
  button.type = 'button';
  button.className = `app-ui-button app-ui-button--${ACTION_VARIANTS[kind]} app-ui-button--sm`;
  button.textContent = context.intl.t(`components.docs.suggestion.${kind}`);
  button.setAttribute('data-test-suggestion-action', kind);
  // keep the editor's selection: the button decides, it does not move the cursor
  button.addEventListener('mousedown', (event) => event.preventDefault());
  button.addEventListener('click', (event) => {
    event.preventDefault();
    context.decide?.(kind, id);
  });
  return button;
}

/**
 * Builds the card element of a proposed block: the header, the content (the editable content DOM), the reason and
 * the actions (see `blockActions`).
 *
 * @method buildCard
 * @param {Object} context
 * @return {{dom: HTMLElement, content: HTMLElement, render: Function}}
 * @private
 */
function buildCard(context) {
  let part = (tag, className, test) => {
    let element = document.createElement(tag);
    element.className = className;
    if (test) {
      element.setAttribute(test, '');
    }
    return element;
  };
  let dom = part('section', 'docs-suggestion-block', 'data-test-suggestion-block');
  let header = part('header', 'docs-suggestion-block__header');
  header.contentEditable = 'false';
  let spinner = part('span', 'docs-suggestion-block__spinner', 'data-test-suggestion-spinner');
  spinner.setAttribute('aria-hidden', 'true');
  let title = part('span', 'docs-suggestion-block__title', 'data-test-suggestion-title');
  let asker = part('span', 'docs-suggestion-block__asker', 'data-test-suggestion-asker');
  header.append(spinner, title, asker);
  let content = part('div', 'docs-suggestion-block__content');
  let reason = part('p', 'docs-suggestion-block__reason', 'data-test-suggestion-reason');
  reason.contentEditable = 'false';
  let actions = part('div', 'docs-suggestion-block__actions', 'data-test-suggestion-actions');
  actions.contentEditable = 'false';
  dom.append(header, content, reason, actions);

  let shown = null;
  let render = (block) => {
    let attrs = block.attrs;
    let foreign = isForeign(attrs, context);
    let kinds = foreign ? [] : blockActions(attrs);
    let key = `${attrs.id}|${kinds.join(',')}`;
    if (key !== shown) {
      shown = key;
      actions.replaceChildren(
        ...kinds.map((kind) => actionButton(kind, attrs.id, context)),
      );
    }
    // a delete suggestion and a streaming block are decided with the buttons only
    // and so is somebody else's proactive suggestion
    content.contentEditable =
      foreign || attrs.op === 'delete' || attrs.streaming === true
        ? 'false'
        : 'inherit';
    dom.toggleAttribute('data-foreign', foreign);
    dom.setAttribute('data-op', attrs.op);
    dom.toggleAttribute('data-streaming', attrs.streaming === true);
    dom.setAttribute('aria-busy', attrs.streaming === true ? 'true' : 'false');
    title.textContent = blockHeader(attrs, context);
    let { asker: name } = suggestionAuthors(attrs, context);
    asker.textContent = foreign
      ? suggestedFor(attrs, context)
      : name
        ? context.intl.t('components.docs.suggestion.askedBy', { asker: name })
        : '';
    reason.textContent = attrs.reason ?? '';
    reason.hidden = !attrs.reason;
  };
  return { dom, content, render };
}

/**
 * Gives the proposed block its node view.
 *
 * @method withNodeView
 * @param {Node} node The Deltos proposedBlock node
 * @param {Object} context
 * @return {Node}
 * @private
 */
function withNodeView(node, context) {
  return node.extend({
    addNodeView() {
      return ({ node: block }) => {
        let { dom, content, render } = buildCard(context);
        render(block);
        return {
          dom,
          contentDOM: content,
          update(updated) {
            if (updated.type !== block.type) {
              return false;
            }
            render(updated);
            return true;
          },
        };
      };
    },
  });
}

/**
 * Replaces the Deltos suggestion extensions with the ones that show them.
 *
 * @method suggestionExtensions
 * @param {Array<Extension>} extensions The Deltos editor extensions
 * @param {Object} context `{ intl, resolveName, decide }`; `decide(kind, id)` runs a proposed block's action
 * @return {Array<Extension>}
 * @public
 */
export function suggestionExtensions(extensions, context) {
  return extensions.map((extension) => {
    switch (extension.name) {
      case 'suggestionInsert':
        return withMarkLabel(extension, 'insert', context);
      case 'suggestionDelete':
        return withMarkLabel(extension, 'delete', context);
      case 'proposedBlock':
        return withNodeView(extension, context);
      default:
        return extension;
    }
  });
}
