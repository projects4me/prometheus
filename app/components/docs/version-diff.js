/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';
import { cached } from '@glimmer/tracking';
import { blockDiff } from 'prometheus/utils/docs/block-diff';
import { wordDiff } from 'prometheus/utils/docs/word-diff';

/**
 * Renders the block diff of two doc HTML documents. Unchanged blocks show as sanitized content, added and removed
 * blocks keep their (sanitized) content with an edge, a tint and a text label, changed blocks show their text from
 * the word diff segments with escaped bindings. Display only: it gets the two html strings and computes only the diff.
 *
 * Arguments: `@before` (the older html), `@after` (the newer html).
 *
 * @class DocsVersionDiffComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DocsVersionDiffComponent extends Component {
    @service intl;

    /**
     * The blocks to show: `{ kind, label, html, segments }`; `segments` only for a changed block.
     *
     * @property entries
     * @type Array
     */
    @cached
    get entries() {
        return blockDiff(this.args.before ?? '', this.args.after ?? '').map((item) => {
            let label = ['added', 'removed', 'changed'].includes(item.kind) ? this.intl.t(`views.app.docs.doc.compare.${item.kind}`) : null;
            if (item.kind === 'changed') {
                return { kind: item.kind, label, segments: wordDiff(item.before.text, item.after.text) };
            }
            return { kind: item.kind, label, html: (item.after ?? item.before).html };
        });
    }

    /**
     * True when no block changed
     *
     * @property isEmpty
     * @type Boolean
     */
    get isEmpty() {
        return this.entries.every((entry) => entry.kind === 'same');
    }
}
