/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';
import { OPEN_STATUSES } from 'prometheus/services/doc-assist';

const ICONS = { open: 'refresh', done: 'check', stopped: 'ban', failed: 'exclamation-triangle' };

/**
 * One chip for a Clio request of mine on the doc, in the editor toolbar.
 *
 * - `@request` ({id, kind, status, reason}) from the doc-assist service
 * - `@suggestions` (Number) the suggestions in the doc that came from this request
 * - `@notes` (Number) the review notes in the doc that came from this request
 * - `@onShowNotes` (Function, optional) opens the Review notes list; a finished Review with notes offers it
 *
 * @class DocsAssistStatusComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsAssistStatusComponent extends Component {
  @service intl;
  @service docAssist;

  /** open, done, stopped or failed */
  get state() {
    let status = this.args.request.status;
    return OPEN_STATUSES.includes(status) ? 'open' : status;
  }

  get icon() {
    return ICONS[this.state] ?? ICONS.open;
  }

  get dismissable() {
    return this.state !== 'open';
  }

  /** Whether this is a finished Review that wrote notes */
  get hasNotes() {
    return this.args.request.kind === 'review' && this.state === 'done' && (this.args.notes ?? 0) > 0;
  }

  get text() {
    let { kind, reason } = this.args.request;
    let state = this.hasNotes ? 'doneWithNotes' : this.state;
    let key = `components.docs.assistStatus.${kind === 'review' ? 'review' : 'ask'}.${state}`;
    return this.intl.t(key, { count: this.args.suggestions ?? 0, notes: this.args.notes ?? 0, reason: this.reason(reason) });
  }

  /** The readable reason of a failure; unknown reasons fall back to the generic one. */
  reason(reason) {
    let key = `components.docs.assistStatus.reasons.${reason}`;
    return reason && this.intl.exists(key) ? this.intl.t(key) : this.intl.t('components.docs.assistStatus.reasons.generic');
  }

  @action
  dismiss() {
    this.docAssist.dismiss(this.args.request.id);
  }
}
