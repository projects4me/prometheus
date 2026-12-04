/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { menuPosition } from 'prometheus/utils/ui/menu-placement';

/**
 * The small popover with Accept and Reject on a suggestion mark of the Docs editor, anchored to the marked text
 * (docs/ui/patterns/anchored-popovers.md): fixed to the viewport at the measured place, clamped to the window, placed
 * again on scroll and resize, closed on Esc (focus returns to the mark), an outside click, or a scroll that takes the
 * mark out of view.
 *
 * Arguments:
 * - `@anchor` (HTMLElement) the marked text it points at
 * - `@focus` (Boolean) move focus to Accept when it opens (it was opened by keyboard)
 * - `@onAccept` (Function) Accept was chosen
 * - `@onReject` (Function) Reject was chosen
 * - `@onClose` (Function) the popover closes without a choice
 *
 * @class DocsSuggestionPopoverComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsSuggestionPopoverComponent extends Component {
  /**
   * The popover element, while it is shown.
   *
   * @property element
   * @type HTMLElement|null
   * @for DocsSuggestionPopoverComponent
   * @private
   */
  element = null;

  /**
   * Places the popover, starts following scroll, resize and Esc, and focuses Accept when asked.
   *
   * @method setup
   * @param {HTMLElement} element
   * @return {void}
   * @public
   */
  @action
  setup(element) {
    this.element = element;
    this.place();
    window.addEventListener('resize', this.place);
    document.addEventListener('scroll', this.onScroll, true);
    document.addEventListener('keydown', this.onKeydown);
    if (this.args.focus) {
      element.querySelector('button')?.focus({ preventScroll: true });
    }
  }

  /**
   * Puts the popover under (or above) the marked text, inside the window.
   *
   * @method place
   * @return {void}
   * @private
   */
  place = () => {
    let element = this.element;
    let anchor = this.args.anchor;
    if (!element || !anchor?.isConnected) {
      return;
    }
    let { left, top } = menuPosition(
      anchor.getBoundingClientRect(),
      { width: element.offsetWidth, height: element.offsetHeight },
      { width: window.innerWidth, height: window.innerHeight },
      'start',
    );
    element.style.left = `${left}px`;
    element.style.top = `${top}px`;
  };

  /**
   * Places the popover again on scroll, or closes it once the marked text has left the window.
   *
   * @method onScroll
   * @return {void}
   * @private
   */
  onScroll = () => {
    let anchor = this.args.anchor;
    if (!anchor?.isConnected) {
      this.args.onClose?.();
      return;
    }
    let box = anchor.getBoundingClientRect();
    if (box.bottom < 0 || box.top > window.innerHeight) {
      this.args.onClose?.();
      return;
    }
    this.place();
  };

  /**
   * Esc closes the popover and gives focus back to the marked text.
   *
   * @method onKeydown
   * @param {KeyboardEvent} event
   * @return {void}
   * @private
   */
  onKeydown = (event) => {
    if (event.key !== 'Escape') {
      return;
    }
    event.preventDefault();
    let anchor = this.args.anchor;
    this.args.onClose?.();
    if (anchor?.isConnected) {
      anchor.focus({ preventScroll: true });
    }
  };

  /**
   * A click outside the popover closes it.
   *
   * @method clickOutside
   * @return {void}
   * @public
   */
  @action
  clickOutside() {
    this.args.onClose?.();
  }

  willDestroy() {
    super.willDestroy(...arguments);
    window.removeEventListener('resize', this.place);
    document.removeEventListener('scroll', this.onScroll, true);
    document.removeEventListener('keydown', this.onKeydown);
    this.element = null;
  }
}
