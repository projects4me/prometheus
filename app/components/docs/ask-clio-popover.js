/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { menuPosition } from 'prometheus/utils/ui/menu-placement';

/** The longest prompt Gaia takes */
export const PROMPT_MAX_LENGTH = 4000;

/**
 * The popover of Ask Clio, anchored to the toolbar button (docs/ui/patterns/anchored-popovers.md): a required
 * prompt with a character count, Ask and Cancel. It is placed like Docs::SuggestionPopover and closes on Esc, an
 * outside click or Cancel. A second Ask while the first is sending is dropped.
 *
 * Arguments:
 * - `@anchor` (HTMLElement) the Ask Clio button
 * - `@count` (Number) how many blocks the selection touches; 0 means the whole doc
 * - `@onAsk` (Function) called with the trimmed prompt; resolves true when the request was accepted
 * - `@onClose` (Function) the popover closes
 *
 * @class DocsAskClioPopoverComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsAskClioPopoverComponent extends Component {
  @tracked prompt = '';
  maxLength = PROMPT_MAX_LENGTH;
  element = null;
  sending = false;

  get length() {
    return (this.prompt ?? '').length;
  }

  get cannotAsk() {
    let length = (this.prompt ?? '').trim().length;
    return length < 1 || this.length > this.maxLength;
  }

  @action
  setup(element) {
    this.element = element;
    this.place();
    window.addEventListener('resize', this.place);
    document.addEventListener('keydown', this.onKeydown);
    element.querySelector('textarea')?.focus({ preventScroll: true });
  }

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

  onKeydown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
    }
  };

  @action
  clickOutside(event) {
    if (event?.target && this.args.anchor?.contains(event.target)) {
      return;
    }
    this.close();
  }

  @action
  close() {
    this.args.onClose?.();
    let anchor = this.args.anchor;
    if (anchor?.isConnected) {
      anchor.focus({ preventScroll: true });
    }
  }

  @action
  async ask() {
    if (this.sending || this.cannotAsk) {
      return;
    }
    this.sending = true;
    try {
      let accepted = await this.args.onAsk?.(this.prompt.trim());
      if (accepted && !(isDestroying(this) || isDestroyed(this))) {
        this.args.onClose?.();
      }
    } finally {
      this.sending = false;
    }
  }

  willDestroy() {
    super.willDestroy(...arguments);
    window.removeEventListener('resize', this.place);
    document.removeEventListener('keydown', this.onKeydown);
    this.element = null;
  }
}
