/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { emptyLayout } from 'prometheus/utils/split-view-layout';

/**
 * The storage key of the demo's layout.
 *
 * @property DEMO_STORAGE_KEY
 * @type String
 * @final
 */
export const DEMO_STORAGE_KEY = 'developer-split-view-demo';

const LONG_LABEL = 'Conversations about the quarterly release and its follow-ups';

/**
 * The Component Library demo of AppUi::SplitView: a thread list, the thread (main) and an optional details pane on
 * the right, with controls for the count badge, a long label and the flush variant. Layout changes go to the event
 * log; Reset forgets the kept layout.
 *
 * @class DeveloperDemosSplitViewComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class DeveloperDemosSplitViewComponent extends Component {

    /**
     * Forgets the demo's kept layout on Reset.
     *
     * @property splitViewPreference
     * @type Ember.Service
     * @for DeveloperDemosSplitViewComponent
     * @private
     */
    @service splitViewPreference;

    storageKey = DEMO_STORAGE_KEY;

    threads = ['Release checklist', 'Sprint planning', 'Design review notes', 'Onboarding questions'];

    body = 'The main pane takes the space the side panes leave. It never collapses and never gets narrower than its minimum width.';

    @tracked withDetails = true;
    @tracked withCount = true;
    @tracked longLabel = false;
    @tracked flush = false;
    @tracked headless = false;

    /**
     * One number per rendering of the split view; Reset renders a new one so it reads the forgotten layout.
     *
     * @property generations
     * @type Array<Number>
     * @for DeveloperDemosSplitViewComponent
     * @public
     */
    @tracked generations = [1];

    get listLabel() {
        return this.longLabel ? LONG_LABEL : 'Threads';
    }

    @action
    toggle(key) {
        this[key] = !this[key];
    }

    @action
    layoutChanged(log, layout) {
        log.log('layoutChange', layout);
    }

    @action
    reset() {
        this.splitViewPreference.write(this.storageKey, emptyLayout());
        this.withDetails = true;
        this.withCount = true;
        this.longLabel = false;
        this.flush = false;
        this.headless = false;
        this.generations = [this.generations[0] + 1];
    }
}
