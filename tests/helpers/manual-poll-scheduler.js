/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PollSchedulerService from 'prometheus/services/poll-scheduler';

/**
 * A poll scheduler that fires nothing by itself: `run` calls the pending function and returns what it returns, so
 * a test awaits the poll and no request can be in flight when the app is torn down.
 *
 * @class ManualPollScheduler
 * @extends PollSchedulerService
 */
export class ManualPollScheduler extends PollSchedulerService {
  fn = null;

  schedule(fn) {
    this.fn = fn;
  }

  cancel() {
    this.fn = null;
  }

  get pending() {
    return this.fn !== null;
  }

  /**
   * Runs the pending poll, if any, and waits for it.
   *
   * @method run
   * @return {Promise<void>}
   */
  async run() {
    let fn = this.fn;
    this.fn = null;
    await fn?.();
  }
}

/**
 * Registers the manual scheduler on the owner. Call it before anything looks the service up.
 *
 * @method useManualPollScheduler
 * @param {Object} owner
 * @return {ManualPollScheduler}
 */
export default function useManualPollScheduler(owner) {
  owner.register('service:poll-scheduler', ManualPollScheduler);
  return owner.lookup('service:poll-scheduler');
}
