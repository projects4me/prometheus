/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

/** The link schemes the editor accepts */
const ALLOWED = /^(https?:\/\/|mailto:)\S+$/i;

/**
 * Whether the text is a link the editor accepts: http, https or mailto only.
 *
 * @method isAllowedUrl
 * @param {String} url
 * @return {Boolean}
 * @public
 */
export function isAllowedUrl(url) {
  return ALLOWED.test((url ?? '').trim());
}

/**
 * The small modal that sets or removes a link of the Docs editor.
 *
 * Arguments:
 * - `@href` (String) the link at the cursor, if any; with it the modal also offers Remove link
 * - `@onSave` (Function) called with the trimmed URL
 * - `@onRemove` (Function) called to remove the link
 * - `@onClose` (Function) called when the modal closes
 *
 * @class DocsLinkModalComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsLinkModalComponent extends Component {
  @service intl;

  @tracked url = this.args.href ?? '';

  /** Whether the URL is empty or not an accepted link. */
  get cannotSave() {
    return !isAllowedUrl(this.url);
  }

  /** The message the field shows once it was left with a URL that is not accepted. */
  get message() {
    return this.cannotSave ? this.intl.t('components.docs.linkModal.invalid') : '';
  }

  @action
  save() {
    if (this.cannotSave) {
      return false;
    }
    this.args.onSave?.(this.url.trim());
    return true;
  }

  @action
  remove() {
    this.args.onRemove?.();
  }
}
