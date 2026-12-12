/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { htmlSafe } from '@ember/template';
import { parse } from 'prometheus/utils/query/parse';
import { serialize } from 'prometheus/utils/query/serializer';
import { complete } from 'prometheus/utils/query/completer';

/**
 * The text editor of ezSearch. The user types a loose query; on Enter or blur it is parsed against
 * `@schema` and, when it reads, reported with `@onChange(tree)` and replaced by the exact Gaia format. Ctrl/Cmd+Enter also runs it with `@onRun()`.
 * Errors are shown under the input and nothing is reported. A suggestion menu from `complete()` helps
 * while typing.
 *
 * Arguments: `@tree`, `@schema`, `@placeholder`, `@onChange(tree)`, `@onErrors(errors)` and `@onRun()`.
 *
 * @class SearchBar
 * @namespace Prometheus.Components.EzSearch
 * @extends Component
 */
export default class EzSearchSearchBarComponent extends Component {
    @service intl;

    @tracked draft = null;
    @tracked focused = false;
    @tracked menuOpen = false;
    @tracked activeIndex = 0;
    @tracked cursor = 0;
    @tracked errors = [];
    @tracked placement = { end: false, up: false };
    @tracked anchorBox = null;

    /**
     * Keep the parse errors of the text and report them with `@onErrors(errors)`.
     *
     * @method setErrors
     * @param {Array} errors
     */
    setErrors(errors) {
        this.errors = errors;
        this.args.onErrors?.(errors);
    }

    /**
     * The text of the input: the draft while editing, else the exact format of `@tree`.
     *
     * @property text
     * @type String
     */
    get text() {
        if (this.draft !== null) {
            return this.draft;
        }

        return this.args.tree ? serialize(this.args.tree).query : '';
    }

    get completion() {
        return complete(this.text, this.cursor, this.args.schema);
    }

    /**
     * The suggestions as menu items, with a section header before the first of each kind.
     *
     * @property items
     * @type Array
     */
    get items() {
        let seen = new Set();

        return this.completion.suggestions.map((suggestion, index) => {
            let first = !seen.has(suggestion.kind);

            seen.add(suggestion.kind);

            return {
                suggestion,
                header: first ? this.intl.t(`components.ezSearch.searchBar.sections.${suggestion.kind}`) : null,
                label: this.labelOf(suggestion),
                active: index === this.activeIndex,
            };
        });
    }

    get showMenu() {
        return this.menuOpen && this.items.length > 0;
    }

    get showQueryText() {
        return !this.focused && this.draft === null && this.text !== '';
    }

    get messages() {
        return this.errors.map((error) => ({
            text: this.intl.t(`components.ezSearch.errors.${error.code}`, error.params || {}),
            position: error.start + 1,
        }));
    }

    labelOf(suggestion) {
        if (suggestion.label.startsWith('components.')) {
            return this.intl.t(suggestion.label, suggestion.params || {});
        }

        return suggestion.label;
    }

    /**
     * Parse the draft. A query that reads is reported and its exact format shown; errors stay visible.
     *
     * @method commit
     * @return {Boolean} Whether the text parsed
     */
    commit() {
        if (this.draft === null) {
            return true;
        }

        let { tree, errors } = parse(this.draft, this.args.schema);

        this.setErrors(errors);

        if (errors.length > 0) {
            return false;
        }

        this.draft = null;
        this.args.onChange?.(tree);

        return true;
    }

    syncCursor(event) {
        let cursor = event.target.selectionStart ?? this.text.length;

        if (cursor !== this.cursor) {
            this.cursor = cursor;
            this.activeIndex = 0;
        }
    }

    @action
    onInput(event) {
        this.draft = event.target.value;
        this.syncCursor(event);
        this.setErrors([]);
        this.activeIndex = 0;
        this.menuOpen = true;
    }

    @action
    onFocus(event) {
        this.focused = true;
        this.syncCursor(event);
        this.menuOpen = true;
    }

    @action
    onBlur() {
        this.focused = false;
        this.menuOpen = false;
        this.commit();
    }

    @action
    onCaret(event) {
        if (['ArrowUp', 'ArrowDown', 'Enter', 'Tab', 'Escape'].includes(event.key)) {
            return;
        }
        this.syncCursor(event);
    }

    @action
    onKeydown(event) {
        if (event.isComposing || event.keyCode === 229) {
            return;
        }

        let count = this.items.length;

        if (this.showMenu && event.key === 'ArrowDown') {
            event.preventDefault();
            this.activeIndex = (this.activeIndex + 1) % count;
        } else if (this.showMenu && event.key === 'ArrowUp') {
            event.preventDefault();
            this.activeIndex = (this.activeIndex - 1 + count) % count;
        } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            if (this.commit()) {
                this.args.onRun?.();
            }
        } else if (this.showMenu && (event.key === 'Tab' || (event.key === 'Enter' && this.draft !== null))) {
            event.preventDefault();
            this.accept(this.completion.suggestions[this.activeIndex], event.target);
        } else if (event.key === 'Escape' && this.menuOpen) {
            event.preventDefault();
            this.menuOpen = false;
        } else if (event.key === 'Enter') {
            event.preventDefault();
            this.commit();
        }
    }

    accept(suggestion, input) {
        let { replaceStart, replaceEnd } = this.completion;
        let text = this.text;
        let needsSpace = suggestion.kind !== 'bracket' && !text.slice(replaceEnd).startsWith(' ');
        let inserted = suggestion.insert + (needsSpace ? ' ' : '');

        this.draft = text.slice(0, replaceStart) + inserted + text.slice(replaceEnd);
        this.cursor = replaceStart + inserted.length;
        this.activeIndex = 0;
        this.setErrors([]);

        if (input) {
            let position = this.cursor;

            input.value = this.draft;
            input.setSelectionRange?.(position, position);
        }
    }

    @action
    pick(suggestion, event) {
        // mousedown keeps the focus in the input
        event.preventDefault();
        this.accept(suggestion, event.currentTarget.closest('.ez-search-bar').querySelector('input'));
    }

    @action
    clickItem(suggestion, event) {
        event.preventDefault();

        // a click without a preceding mousedown (assistive technology) has no pointer detail
        if (event.detail === 0) {
            this.pick(suggestion, event);
        }
    }

    /**
     * The selector of the element the menu is placed against: the host's `@menuAnchor` or the bar itself.
     *
     * @property anchorSelector
     * @type {String}
     */
    get anchorSelector() {
        return this.args.menuAnchor || '.ez-search-bar';
    }

    /**
     * The inline offsets of the menu when the host passed `@menuAnchor`: the same left and width as the anchor row,
     * below it (or above, with the `--up` placement). Empty without an anchor, so the menu follows the input.
     *
     * @property menuStyle
     * @type {SafeString|undefined}
     */
    get menuStyle() {
        let box = this.anchorBox;

        if (!this.args.menuAnchor || !box) {
            return undefined;
        }
        let vertical = this.placement.up ? `bottom:${box.bottom}px` : `top:${box.top}px`;

        return htmlSafe(`left:${box.left}px;right:auto;width:${box.width}px;${vertical}`);
    }

    /**
     * Keep where the menu opens, measured by `{{place-menu}}` when it opens and when the window resizes.
     *
     * @method onPlacement
     * @param {Object} placement `{ end, up }`
     * @param {Object} [rects] `{ anchor, parent }`, the anchor's and the menu's offset parent's rectangles
     */
    @action
    onPlacement(placement, rects) {
        if (this.isDestroying || this.isDestroyed) {
            return;
        }
        let anchored = this.args.menuAnchor && rects?.parent;

        if (anchored) {
            // the row's own edges decide: no growing to the end
            placement = { end: false, up: placement.up };
            // the rectangles are in screen pixels, the offsets in layout pixels (they differ when an ancestor is scaled)
            let { anchor, parent } = rects;
            let scale = rects.scale || 1;
            let box = {
                left: Math.round((anchor.left - parent.left) / scale),
                width: Math.round(anchor.width / scale),
                top: Math.round((anchor.bottom - parent.top) / scale),
                bottom: Math.round((parent.bottom - anchor.top) / scale),
            };
            let old = this.anchorBox;

            if (!old || old.left !== box.left || old.width !== box.width || old.top !== box.top || old.bottom !== box.bottom) {
                this.anchorBox = box;
            }
        }
        if (placement.end !== this.placement.end || placement.up !== this.placement.up) {
            this.placement = placement;
        }
    }

    @action
    focusInput(event) {
        event.currentTarget.parentElement?.querySelector('input')?.focus();
    }
}
