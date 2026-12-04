/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';

/**
 * The most characters a reject reason may have.
 *
 * @property REJECT_REASON_MAX
 * @type Number
 * @public
 */
export const REJECT_REASON_MAX = 500;

/**
 * The small modal that rejects one of Clio's suggestions, with an optional reason.
 *
 * Arguments:
 * - `@onReject` (Function) called with the trimmed reason ('' when none was given)
 * - `@onClose` (Function) called when the modal closes
 *
 * @class DocsRejectSuggestionModalComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsRejectSuggestionModalComponent extends Component {
  /**
   * The reason typed so far.
   *
   * @property reason
   * @type String
   * @for DocsRejectSuggestionModalComponent
   * @public
   */
  @tracked reason = '';

  /**
   * The field's character limit.
   *
   * @property maxLength
   * @type Number
   * @for DocsRejectSuggestionModalComponent
   * @public
   */
  maxLength = REJECT_REASON_MAX;

  /**
   * Rejects with the reason, cut to the limit.
   *
   * @method reject
   * @return {Boolean}
   * @public
   */
  @action
  reject() {
    let reason = (this.reason ?? '').trim().slice(0, REJECT_REASON_MAX);
    this.args.onReject?.(reason);
    return true;
  }
}
