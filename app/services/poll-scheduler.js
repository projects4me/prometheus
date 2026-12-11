/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';

/**
 * Owns the time of a poll: one pending call at a time, run after a delay. A service so that the owner can swap in
 * a manual one in tests, where nothing fires by itself and a step runs the poll and awaits it.
 *
 * @class PollSchedulerService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class PollSchedulerService extends Service {
  timer = null;

  /**
   * Runs `fn` after `ms` milliseconds, replacing a call still pending.
   *
   * @method schedule
   * @param {Function} fn
   * @param {Number} ms
   */
  schedule(fn, ms) {
    this.cancel();
    this.timer = setTimeout(() => {
      this.timer = null;
      fn();
    }, ms);
  }

  /**
   * Drops the pending call, if any.
   *
   * @method cancel
   */
  cancel() {
    clearTimeout(this.timer);
    this.timer = null;
  }

  /**
   * Whether a call is pending.
   *
   * @property pending
   * @type Boolean
   */
  get pending() {
    return this.timer !== null;
  }

  willDestroy() {
    super.willDestroy(...arguments);
    this.cancel();
  }
}
