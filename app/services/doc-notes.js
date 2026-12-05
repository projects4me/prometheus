/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import {
  NOTES_MAP,
  groupNotes,
  readNotes,
  setNoteState,
} from 'prometheus/utils/docs/review-notes';

/**
 * Clio's review notes of the doc open in the collab connection (`docCollab.ydoc`), kept up to date with its Y.Map
 * `notes`, and a person's resolve and dismiss of one. The notes follow the Y.Doc: another doc's Y.Doc is watched
 * instead, and none means no notes.
 *
 * @class DocNotesService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 * @public
 */
export default class DocNotesService extends Service {
  /**
   * The collab connection whose Y.Doc holds the notes.
   *
   * @property docCollab
   * @type Ember.Service
   * @for DocNotesService
   * @private
   */
  @service docCollab;

  /**
   * Renewed on every change of the notes, so `notes` is read anew.
   *
   * @property revision
   * @type Number
   * @for DocNotesService
   * @private
   */
  @tracked revision = 0;

  /**
   * The Y.Doc whose notes are observed, or null.
   *
   * @property observed
   * @type Y.Doc|null
   * @for DocNotesService
   * @private
   */
  observed = null;

  /**
   * The notes of the open doc, oldest first.
   *
   * @property notes
   * @type Array<Object>
   * @for DocNotesService
   * @public
   */
  get notes() {
    let ydoc = this.docCollab.ydoc;
    this.observe(ydoc);
    void this.revision;
    return readNotes(ydoc);
  }

  /**
   * The notes by group: `open`, `orphaned` and `closed`.
   *
   * @property groups
   * @type Object
   * @for DocNotesService
   * @public
   */
  get groups() {
    return groupNotes(this.notes);
  }

  /**
   * The count of notes a person still has to act on: open and orphaned.
   *
   * @property pendingCount
   * @type Number
   * @for DocNotesService
   * @public
   */
  get pendingCount() {
    let { open, orphaned } = this.groups;
    return open.length + orphaned.length;
  }

  /**
   * Resolves an open note.
   *
   * @method resolve
   * @param {String} id
   * @return {Boolean} whether the note was resolved
   * @public
   */
  resolve(id) {
    return setNoteState(this.docCollab.ydoc, id, 'resolved');
  }

  /**
   * Dismisses an open note, or clears an orphaned one.
   *
   * @method dismiss
   * @param {String} id
   * @return {Boolean} whether the note was dismissed
   * @public
   */
  dismiss(id) {
    return setNoteState(this.docCollab.ydoc, id, 'dismissed');
  }

  /**
   * Observes the notes of the Y.Doc, and stops observing the one before.
   *
   * @method observe
   * @param {Y.Doc|null} ydoc
   * @return {void}
   * @private
   */
  observe(ydoc) {
    if (ydoc === this.observed) {
      return;
    }
    this.stopObserving();
    if (ydoc) {
      ydoc.getMap(NOTES_MAP).observeDeep(this.changed);
      this.observed = ydoc;
    }
  }

  /**
   * @method stopObserving
   * @return {void}
   * @private
   */
  stopObserving() {
    this.observed?.getMap(NOTES_MAP).unobserveDeep(this.changed);
    this.observed = null;
  }

  /**
   * The notes changed; `revision` is renewed after the current render, since a change can come while it runs.
   *
   * @method changed
   * @return {void}
   * @private
   */
  changed = () => {
    if (this.queued) {
      return;
    }
    this.queued = true;
    queueMicrotask(() => {
      this.queued = false;
      if (!this.isDestroying && !this.isDestroyed) {
        this.revision++;
      }
    });
  };

  willDestroy() {
    super.willDestroy(...arguments);
    this.stopObserving();
  }
}
