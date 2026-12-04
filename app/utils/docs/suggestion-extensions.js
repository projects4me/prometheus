/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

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
 * Builds the card element of a proposed block: the header, the content (the editable content DOM), the reason and
 * an empty actions slot the accept and reject buttons fill later.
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

  let render = (block) => {
    let attrs = block.attrs;
    dom.setAttribute('data-op', attrs.op);
    dom.toggleAttribute('data-streaming', attrs.streaming === true);
    dom.setAttribute('aria-busy', attrs.streaming === true ? 'true' : 'false');
    title.textContent = blockHeader(attrs, context);
    let { asker: name } = suggestionAuthors(attrs, context);
    asker.textContent = name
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
 * @param {Object} context `{ intl, resolveName }`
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
