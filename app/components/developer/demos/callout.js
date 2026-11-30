/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const TEXTS = {
    short: 'Saved searches are shared with the project.',
    long: 'This change reaches every member of the workspace and cannot be undone, with a much longer description that keeps going: averyveryverylongwordwithoutanyspacesthatmustwrapanywhere.'
};

/**
 * Component Library demo of AppUi::Callout: each variant in place and one callout the controls change.
 *
 * @class DeveloperDemosCallout
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class DeveloperDemosCalloutComponent extends Component {
    variants = ['info', 'warning', 'danger', 'success'];
    texts = Object.keys(TEXTS);

    @tracked variant = 'info';
    @tracked textKey = 'short';
    @tracked withTitle = false;
    @tracked withActions = false;
    @tracked dismissible = false;

    get text() {
        return TEXTS[this.textKey];
    }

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
     * @method toggle
     * @param {String} field
     */
    @action
    toggle(field) {
        this[field] = !this[field];
    }

    /**
     * @method logged
     * @param {Object} log The entry's event log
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
        this.variant = 'info';
        this.textKey = 'short';
        this.withTitle = false;
        this.withActions = false;
        this.dismissible = false;
    }
}
