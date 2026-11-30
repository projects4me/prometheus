/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';

const VALUES = {
    short: { label: 'Open issues', value: '24' },
    huge: { label: 'A very long label that is cut off with a tooltip', value: '1234567890123456789012345678901234567890' }
};

/**
 * Component Library demo of AppUi::StatTile, its progress bar and the open/closed chart.
 *
 * @class DeveloperDemosStatTileComponent
 * @namespace Prometheus.Components.Developer.Demos
 * @extends Glimmer.Component
 */
export default class DeveloperDemosStatTileComponent extends Component {
    tones = ['accent', 'ok', 'warn', 'danger', 'info'];
    variants = ['default', 'done', 'danger', 'info'];
    valueChoices = Object.keys(VALUES);
    progress = 60;
    open = 7;
    closed = 5;

    @tracked tone = 'accent';
    @tracked valueChoice = 'short';
    @tracked withProgress = true;

    get label() {
        return VALUES[this.valueChoice].label;
    }

    get value() {
        return VALUES[this.valueChoice].value;
    }

    @action
    setField(key, value) {
        this[key] = value;
    }

    @action
    toggle(key) {
        this[key] = !this[key];
    }

    @action
    reset() {
        this.tone = 'accent';
        this.valueChoice = 'short';
        this.withProgress = true;
    }
}
