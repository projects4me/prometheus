/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * Shows one floating banner (through the banners service) while it is rendered and takes it off when it goes.
 * A new state is a new component: the caller renders it once per state.
 *
 * Arguments:
 * - `@kind` (String) warn, info or err
 * - `@text` (String) the message, already translated
 * - `@actions` (Array) up to two `{ label, onAction }`
 *
 * @class DocsStateBannerComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsStateBannerComponent extends Component {
  @service banners;

  banner = null;

  /**
   * Posts the banner.
   *
   * @method show
   * @return {void}
   * @public
   */
  @action
  show() {
    // The modifier runs while the template renders, where the banners list cannot change yet
    Promise.resolve().then(() => {
      if (this.isDestroying || this.isDestroyed) {
        return;
      }
      this.banner = this.banners.show({
        kind: this.args.kind,
        text: this.args.text,
        actions: this.args.actions,
        dismissible: false,
      });
    });
  }

  willDestroy() {
    super.willDestroy(...arguments);
    this.banner?.dismiss();
    this.banner = null;
  }
}
