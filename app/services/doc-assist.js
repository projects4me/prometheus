/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { getOwner } from '@ember/application';

/** The statuses of a request Clio has not finished */
export const OPEN_STATUSES = ['queued', 'sent', 'running'];

/**
 * Tracks my open Clio requests (Docassist) on the doc that is open, since Gaia publishes no live event for them.
 * `watch` lists my requests for the doc that are still open, `add` takes the one just created, and while any
 * request is open the service polls `GET /docassist/{id}` every `interval` ms. The latest response for a request
 * wins. Polling stops on `unwatch` (route exit, destroy) and when nothing is open any more. A finished request
 * stays as a chip until it is dismissed or `clearAfter` ms have passed.
 *
 * @class DocAssistService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class DocAssistService extends Service {
  @service store;
  @service currentUser;

  /** Milliseconds between two polls. */
  interval = 3000;

  /** Milliseconds a finished request stays as a chip. */
  clearAfter = 30000;

  /**
   * The requests of the watched doc: `{ id, kind, status, reason }`, oldest first.
   *
   * @property requests
   * @type Array
   */
  @tracked requests = [];

  docId = null;
  watching = 0;
  pollTimer = null;
  clearTimers = new Map();
  responses = new Map();
  polling = false;

  /**
   * Starts watching a doc: loads my open requests for it and polls them.
   *
   * @method watch
   * @param {String} docId
   * @return {Promise<void>}
   */
  async watch(docId) {
    this.unwatch();
    this.docId = docId;
    let token = this.watching;
    let userId = this.currentUser.user?.id;
    if (!userId) {
      // without the user the list would show other people's requests: track only the ones added here
      return;
    }
    let query = `(Docassist.docId : ${docId}) AND (Docassist.requestedBy : ${userId})`;
    try {
      let records = await this.store.query('docassist', { query, limit: -1 });
      if (this.isStale(token)) {
        return;
      }
      for (let record of records.slice ? records.slice() : records.toArray()) {
        if (OPEN_STATUSES.includes(record.status)) {
          this.merge(record);
        }
      }
      this.schedule();
    } catch {
      // the chips only help: without the list the request just created is still tracked
    }
  }

  /**
   * Takes a request just created, so it shows and is polled.
   *
   * @method add
   * @param {Docassist} record
   */
  add(record) {
    if (!record || !this.docId || String(record.docId) !== String(this.docId)) {
      return;
    }
    this.merge(record);
    this.schedule();
  }

  /**
   * Removes a chip.
   *
   * @method dismiss
   * @param {String} id
   */
  dismiss(id) {
    clearTimeout(this.clearTimers.get(id));
    this.clearTimers.delete(id);
    this.responses.delete(id);
    this.requests = this.requests.filter((request) => request.id !== id);
  }

  /**
   * Stops polling and forgets the requests.
   *
   * @method unwatch
   */
  unwatch() {
    this.watching++;
    this.docId = null;
    clearTimeout(this.pollTimer);
    this.pollTimer = null;
    // a poll still in flight belongs to the old watch: it is stale, so the next watch may poll at once
    this.polling = false;
    for (let timer of this.clearTimers.values()) {
      clearTimeout(timer);
    }
    this.clearTimers.clear();
    this.responses.clear();
    this.requests = [];
  }

  willDestroy() {
    super.willDestroy(...arguments);
    this.unwatch();
  }

  /**
   * Whether a poll or load started under `token` must stop: the watch changed, or the app is being torn down.
   *
   * @method isStale
   * @param {Number} token
   * @return {Boolean}
   */
  isStale(token) {
    return token !== this.watching || this.isTornDown();
  }

  /**
   * Whether the service, its owner or the store is being torn down. Only a guard: polling stops on `unwatch` and
   * `willDestroy`, but a timer firing during teardown must not start a request on a destroyed store. The owner is
   * checked before the store, because looking a service up on a destroyed owner throws; the ember-data store keeps
   * its own flags, which @ember/destroyable does not see.
   *
   * @method isTornDown
   * @private
   * @return {Boolean}
   */
  isTornDown() {
    if (isDestroying(this) || isDestroyed(this)) {
      return true;
    }
    let owner = getOwner(this);
    if (!owner || isDestroying(owner) || isDestroyed(owner)) {
      return true;
    }
    return Boolean(this.store.isDestroying || this.store.isDestroyed);
  }

  get open() {
    return this.requests.filter((request) => OPEN_STATUSES.includes(request.status));
  }

  /** Puts the record's state into the list, keeping its place. */
  merge(record) {
    let id = String(record.id);
    let entry = { id, kind: record.kind, status: record.status, reason: record.reason ?? '' };
    let known = this.requests.some((request) => request.id === id);
    this.requests = known
      ? this.requests.map((request) => (request.id === id ? entry : request))
      : [...this.requests, entry];
    if (!OPEN_STATUSES.includes(entry.status) && !this.clearTimers.has(id)) {
      this.clearTimers.set(id, setTimeout(() => this.dismiss(id), this.clearAfter));
    }
  }

  schedule() {
    if (this.pollTimer || this.polling || !this.open.length) {
      return;
    }
    this.pollTimer = setTimeout(() => {
      this.pollTimer = null;
      this.poll();
    }, this.interval);
  }

  async poll() {
    let token = this.watching;
    if (this.isStale(token)) {
      return;
    }
    this.polling = true;
    try {
      await Promise.all(this.open.map((request) => this.refresh(request.id, token)));
    } finally {
      // after unwatch the flag belongs to the next watch's polling, not to this one
      if (token === this.watching) {
        this.polling = false;
      }
    }
    if (!this.isStale(token)) {
      this.schedule();
    }
  }

  async refresh(id, token) {
    let sequence = (this.responses.get(id) ?? 0) + 1;
    this.responses.set(id, sequence);
    try {
      let record = await this.store.findRecord('docassist', id, { reload: true });
      // a newer poll for this request, a dismissal or a doc change makes this answer old
      if (this.isStale(token) || this.responses.get(id) !== sequence) {
        return;
      }
      this.merge(record);
    } catch {
      // a failed poll leaves the chip as it was; the next one tries again
    }
  }
}
