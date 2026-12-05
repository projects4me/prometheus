/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';
import { suggestionAuthors } from 'prometheus/utils/docs/suggestion-extensions';

/**
 * One of Clio's review notes in the Review notes list: its severity, the note, who wrote it and for whom, when,
 * and the actions a person may take on it.
 *
 * Arguments:
 * - `@note` (Object) the note, from `readNotes`
 * - `@canAct` (Boolean) whether the person may resolve or dismiss notes (may edit the body)
 * - `@selected` (Boolean) whether the note was picked in the paper
 * - `@onResolve`, `@onDismiss`, `@onShow` (Function) called with the note id; Show puts its block in view
 *
 * @class DocsReviewNoteComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsReviewNoteComponent extends Component {
  /**
   * @property intl
   * @type Ember.Service
   * @for DocsReviewNoteComponent
   * @private
   */
  @service intl;

  /**
   * To name the users a note mentions.
   *
   * @property store
   * @type Ember.Service
   * @for DocsReviewNoteComponent
   * @private
   */
  @service store;

  /**
   * Who wrote the note and who asked for the review.
   *
   * @property authors
   * @type Object
   * @for DocsReviewNoteComponent
   * @private
   */
  get authors() {
    return suggestionAuthors(this.args.note, {
      intl: this.intl,
      resolveName: (id) => this.store.peekRecord('user', id)?.name ?? '',
    });
  }

  /**
   * "Clio · asked by Sam", or "Clio" when no one is named.
   *
   * @property byline
   * @type String
   * @for DocsReviewNoteComponent
   * @public
   */
  get byline() {
    let { author, asker } = this.authors;
    return asker ? this.intl.t('components.docs.reviewNotes.byline', { author, asker }) : author;
  }

  get isOpen() {
    return this.args.note.state === 'open';
  }

  get isOrphaned() {
    return this.args.note.state === 'orphaned';
  }

  get severityIcon() {
    return this.args.note.severity === 'warning' ? 'exclamation-triangle' : 'info-circle';
  }

  /**
   * The state label of a closed note (resolved or dismissed), '' otherwise.
   *
   * @property closedLabel
   * @type String
   * @for DocsReviewNoteComponent
   * @public
   */
  get closedLabel() {
    let state = this.args.note.state;
    return state === 'resolved' || state === 'dismissed' ? this.intl.t(`components.docs.reviewNotes.states.${state}`) : '';
  }
}
