/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';

const TEXTS = {
    short: 'Issue #4712 saved.',
    long: 'Saved, with a much longer description that keeps going past the space the design gives it, so we can see where it wraps: averyveryverylongwordwithoutanyspacesthatmustwrapanywhere.',
    markup: '<b>Markup</b> shows as text.'
};

/**
 * Component Library demo of AppUi::Toast: each kind, a long message and an action, rendered in place, plus a
 * button that posts a toast through the toasts service so it floats in the real host.
 *
 * @class DeveloperDemosToast
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosToastComponent extends Component {
    @service toasts;

    kinds = ['ok', 'err', 'info'];
    texts = Object.keys(TEXTS);
    actions = ['none', 'Undo'];
    longText = TEXTS.long;
    longAction = 'Yes, delete the file and everything attached to it!';

    @tracked kind = 'ok';
    @tracked text = 'short';
    @tracked actionLabel = 'none';

    /**
     * @method setField
     * @param {String} field
     * @param {String} value
     */
    @action
    setField(field, value) {
        this[field] = value;
    }

    /**
     * Post a toast with the chosen options through the toasts service.
     *
     * @method post
     * @param {Object} log The entry's event log
     */
    @action
    post(log) {
        let hasAction = this.actionLabel !== 'none';
        this.toasts.show({
            kind: this.kind,
            text: TEXTS[this.text],
            actionLabel: hasAction ? this.actionLabel : undefined,
            onAction: hasAction ? () => log.log('action', { label: this.actionLabel }) : undefined
        });
        log.log('post', { kind: this.kind, text: this.text, action: this.actionLabel });
    }

    /**
     * @method logged
     * @param {Object} log
     * @param {String} name
     */
    @action
    logged(log, name) {
        log.log(name);
    }

    /**
     * @method reset
     */
    @action
    reset() {
        this.kind = 'ok';
        this.text = 'short';
        this.actionLabel = 'none';
        this.toasts.clear();
    }
}
