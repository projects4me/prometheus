/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Asks the browser to warn before the tab closes or reloads while a check says there is something to lose.
 *
 * @class UnloadGuard
 * @public
 */
export default class UnloadGuard {
  /**
   * @constructor
   * @param {Function} hasUnsaved Returns true while closing the tab would lose changes
   * @param {Window} [target] The window to listen on
   */
  constructor(hasUnsaved, target = window) {
    this.hasUnsaved = hasUnsaved;
    this.target = target;
    this.listener = (event) => {
      if (!this.hasUnsaved()) {
        return;
      }
      event.preventDefault();
      // older browsers need a value to show the prompt
      event.returnValue = '';
    };
  }

  /**
   * Starts listening; calling it twice listens once.
   *
   * @method start
   * @return {void}
   */
  start() {
    this.target.addEventListener('beforeunload', this.listener);
  }

  /**
   * Stops listening.
   *
   * @method stop
   * @return {void}
   */
  stop() {
    this.target.removeEventListener('beforeunload', this.listener);
  }
}
