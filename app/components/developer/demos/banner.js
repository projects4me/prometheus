/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';

const TEXTS = {
    short: 'Your timezone has changed. Update your profile?',
    long: 'This workspace is read-only while maintenance runs, with a much longer description that keeps going past the space the design gives it: averyveryverylongwordwithoutanyspacesthatmustwrapanywhere.',
    markup: '<b>Markup</b> shows as text.'
};

/**
 * Component Library demo of AppUi::Banner: each kind and a long message rendered in place, plus a button that
 * posts a banner through the banners service so it floats in the real host.
 *
 * @class DeveloperDemosBanner
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosBannerComponent extends Component {
    @service banners;

    kinds = ['warn', 'info', 'err'];
    texts = Object.keys(TEXTS);
    actionChoices = ['none', 'two'];
    longText = TEXTS.long;

    @tracked kind = 'warn';
    @tracked text = 'short';
    @tracked actionChoice = 'none';

    timezoneActions = [
        { label: 'Yes', onAction() {} },
        { label: 'No', onAction() {} }
    ];

    reloadActions = [
        { label: 'Reload', onAction() {} },
        { label: 'Dismiss', onAction() {} }
    ];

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
     * Post a banner with the chosen options through the banners service.
     *
     * @method post
     * @param {Object} log The entry's event log
     */
    @action
    post(log) {
        let banner = this.banners.show({
            kind: this.kind,
            text: TEXTS[this.text],
            actions: this.actionChoice === 'none' ? [] : [
                { label: 'Yes', onAction: () => { log.log('yes'); banner.dismiss(); } },
                { label: 'No', onAction: () => { log.log('no'); this.banners.close(banner); } }
            ]
        });
        log.log('post', { kind: this.kind, text: this.text, actions: this.actionChoice });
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
        this.kind = 'warn';
        this.text = 'short';
        this.actionChoice = 'none';
        this.banners.clear();
    }
}
