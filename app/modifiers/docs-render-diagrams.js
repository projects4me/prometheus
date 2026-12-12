/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';
import { registerDestructor } from '@ember/destroyable';
import { service } from '@ember/service';
import { buildWaiter } from '@ember/test-waiters';
import { renderMermaid } from 'prometheus/utils/docs/mermaid';
import { uiCallout, uiDiagramFigure } from 'prometheus/utils/docs/node-view-ui';

const renderWaiter = buildWaiter('docs/render-diagrams:render');
const SELECTOR = 'pre[data-type="diagram"][data-language="mermaid"]:not([data-rendered])';

/**
 * Draws the Mermaid diagram blocks of a doc's saved (sanitized) html shown read-only. Each
 * `pre[data-type="diagram"][data-language="mermaid"]` gets the editor's markup with the drawn SVG; when it can't be
 * drawn the source stays visible with the error callout. An empty source is left as it is. Only the SVG that
 * `renderMermaid` sanitized is inserted as html; the source is always text. Mermaid loads only when a diagram exists.
 *
 * @class DocsRenderDiagrams
 * @namespace Prometheus.Modifiers
 * @extends Modifier
 */
export default class DocsRenderDiagrams extends Modifier {
    @service intl;

    /**
     * Set when the modifier is destroyed, so a late result is dropped. A result of replaced html is dropped by the
     * block's `isConnected` check (Glimmer replaces the nodes); a block whose nodes stay is still drawn by the pass
     * that claimed it.
     *
     * @property destroyed
     * @type Boolean
     * @private
     */
    destroyed = false;

    constructor(owner, args) {
        super(owner, args);
        registerDestructor(this, () => {
            this.destroyed = true;
        });
    }

    /**
     * Draws the diagrams of the element. The html argument is read so the modifier runs again when it changes.
     *
     * @method modify
     * @param {Element} element
     * @param {Array} positional `[html]`
     * @private
     */
    modify(element, [html]) {
        void html;
        let blocks = [...element.querySelectorAll(SELECTOR)];
        if (!blocks.length) {
            return;
        }
        let token = renderWaiter.beginAsync();
        Promise.all(blocks.map(block => this.draw(block)))
            .catch(() => {})
            .finally(() => renderWaiter.endAsync(token));
    }

    /**
     * Draws one block.
     *
     * @method draw
     * @param {Element} block
     * @return {Promise}
     * @private
     */
    async draw(block) {
        let source = block.textContent;
        if (source.trim() === '') {
            return;
        }
        let t = (key, values) => this.intl.t(`components.docs.diagram.${key}`, values);
        let preview = document.createElement('div');
        preview.className = 'docs-diagram__preview';
        preview.setAttribute('data-test-docs-diagram-preview', '');
        preview.setAttribute('aria-busy', 'true');
        let text = document.createElement('code');
        text.className = 'docs-diagram__source';
        text.setAttribute('data-test-docs-diagram-source', '');
        text.textContent = source;
        block.classList.add('docs-diagram');
        block.setAttribute('data-rendered', '');
        block.setAttribute('data-test-docs-diagram', '');
        block.setAttribute('data-mode', 'view');
        block.replaceChildren(preview, text);
        try {
            let svg = await renderMermaid(source);
            if (!this.destroyed && block.isConnected) {
                preview.removeAttribute('aria-busy');
                preview.replaceChildren(uiDiagramFigure(svg, t('label')));
            }
        } catch (error) {
            if (!this.destroyed && block.isConnected) {
                let reason = String(error?.message ?? error ?? '').trim();
                preview.removeAttribute('aria-busy');
                block.setAttribute('data-error', '');
                preview.replaceChildren(uiCallout('danger', t('error', { reason })));
            }
        }
    }
}
