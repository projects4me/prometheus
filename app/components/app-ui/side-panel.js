/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { modifier } from 'ember-modifier';
import { loadPinned, savePinned } from 'prometheus/utils/app-ui/side-panel-pin';
import { isInField } from 'prometheus/utils/dom/is-in-field';

/**
 * AppUi::SidePanel is the panel surface beside a board, a chart, a list or a calendar: it floats over the right side
 * of the caller's container (below the header), docks as a column of the caller's flex row when pinned, and is a
 * peek bar then a full sheet on phones and tablets. It owns the layout, the remembered pin (per @pinKey), Esc, and
 * focus moving in on open and back to the opener on close; the caller draws the content in the blocks peek, header
 * (which yields togglePin, isPinned and closeOrBack for the caller's buttons), body and footer. Spec:
 * docs/ui/components/side-panel.md.
 *
 * @class AppUiSidePanel
 * @namespace Prometheus.Components.AppUi
 * @extends Component
 */
export default class AppUiSidePanelComponent extends Component {
    @service viewport;

    /**
     * The element that had focus before the panel opened; focus goes back to it on close
     *
     * @property returnFocus
     * @type HTMLElement|null
     * @private
     */
    returnFocus = null;

    /**
     * The user's pin choice, read from the browser under @pinKey
     *
     * @property storedPinned
     * @type Boolean
     * @private
     */
    @tracked storedPinned = loadPinned(this.args.pinKey);

    /**
     * On phones: the full sheet is open instead of the peek bar
     *
     * @property sheetOpen
     * @type Boolean
     * @private
     */
    @tracked sheetOpen = false;

    /**
     * The component's own element, set once it is in the page
     *
     * @property rootElement
     * @type HTMLElement|null
     * @private
     */
    @tracked rootElement = null;

    /**
     * Docked as a column: @pinned when the caller sets it, else the stored choice
     *
     * @property isPinned
     * @type Boolean
     * @public
     */
    get isPinned() {
        return this.args.pinned ?? this.storedPinned;
    }

    /**
     * Phones and tablets (up to $p4m-bp-tablet) get the sheet
     *
     * @property isNarrow
     * @type Boolean
     * @public
     */
    get isNarrow() {
        return Boolean(this.viewport.isTablet);
    }

    /**
     * Whether phones show the peek bar before the sheet (@peek, default true)
     *
     * @property hasPeek
     * @type Boolean
     * @public
     */
    get hasPeek() {
        return this.args.peek ?? true;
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
        return this.isNarrow && this.hasPeek && !this.sheetOpen;
    }

    /**
     * What the header block gets to draw its buttons
     *
     * @property api
     * @type Object
     * @public
     */
    get api() {
        return {
            togglePin: this.togglePin,
            isPinned: this.isPinned,
            isNarrow: this.isNarrow,
            layout: this.layout,
            closeOrBack: this.closeOrBack,
            close: this.close
        };
    }

    /**
     * The pin button: docks the panel as a column or lets it float again, and remembers the choice under @pinKey
     *
     * @method togglePin
     * @public
     */
    @action
    togglePin() {
        let pinned = !this.isPinned;
        this.storedPinned = pinned;
        savePinned(this.args.pinKey, pinned);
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
        if (this.isNarrow && this.hasPeek && this.sheetOpen) {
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
     * Esc closes (or goes back to the peek bar) unless a field took it; other keys go to @onKeydown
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
        if (event.key === 'Escape') {
            if (!isInField(event.target)) {
                event.preventDefault();
                this.closeOrBack();
            }
            return;
        }
        this.args.onKeydown?.(event);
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
     * Listens for the keys on the surface (it renders outside the root on phones)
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
     * Adds the caller's test hooks, data-test-<@testHook><suffix>, beside the panel's own data-test-side-panel ones,
     * so a caller keeps its selectors on the parts the panel draws. The root's hook holds the layout.
     *
     * @property testHook
     * @type Modifier
     * @public
     */
    testHook = modifier((element, [suffix, value]) => {
        if (this.args.testHook) {
            element.setAttribute(`data-test-${this.args.testHook}${suffix}`, value ?? '');
        }
    });

    willDestroy() {
        super.willDestroy(...arguments);
        if (this.returnFocus?.isConnected) {
            this.returnFocus.focus({ preventScroll: true });
        }
    }
}
