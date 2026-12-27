/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroyed, isDestroying, registerDestructor } from '@ember/destroyable';
import { TEST_GIVE_UP_AFTER, TEST_POLL_INTERVAL, parseScopes, waitPhase } from 'prometheus/utils/workspace/connection-test';
import { firstMessage } from 'prometheus/utils/workspace/connection-page';

/**
 * The Test connection box of the connection page: starts the connector's side-effect-free test, re-reads the test row
 * every 2 s until it leaves `queued` (the job.completed event waits on the interactive lane), and shows the newest
 * test: passed or failed, the message and the missing scopes. The page opens on the newest test. Polling stops when
 * the page is left, after 60 s, and on every destroyed check after an await.
 *
 * @class IntegrationConnectionTestComponent
 * @namespace Prometheus.Components.Integration
 * @extends Component
 *
 * @param {Integrationconnection} connection
 * @param {Boolean} canTest
 * @param {Function} onResult called with the finished test, so the page re-reads the connection
 */
export default class IntegrationConnectionTestComponent extends Component {
    @service integrationConnectionTest;
    @service pollScheduler;
    @service toasts;
    @service intl;

    /**
     * The test shown: the newest one, or the one just started
     *
     * @property test
     * @type Integrationconnectiontest
     */
    @tracked test = null;

    /**
     * Whether a test is queued and being waited for, or the POST is in flight
     *
     * @property waiting
     * @type Boolean
     */
    @tracked waiting = false;

    /**
     * How long the current test has been waited for, in ms
     *
     * @property waited
     * @type Number
     */
    @tracked waited = 0;

    /**
     * Gives up waiting after 60 s: the test may still finish, and shows when the page is opened again
     *
     * @property gaveUp
     * @type Boolean
     */
    @tracked gaveUp = false;

    /**
     * The generation of the current test: a poll of an older one ends quietly
     *
     * @property run
     * @type Number
     */
    run = 0;

    constructor() {
        super(...arguments);
        // looked up now: on teardown the owner may already be gone and a lazy lookup would throw
        let scheduler = this.pollScheduler;
        registerDestructor(this, () => scheduler.cancel());
        this.open();
    }

    get phase() {
        return this.gaveUp ? 'gaveUp' : waitPhase(this.waited);
    }

    get isSlow() {
        return this.waiting && this.phase === 'slow';
    }

    get result() {
        let status = this.test?.status;
        return status === 'passed' || status === 'failed' ? status : null;
    }

    get scopes() {
        return parseScopes(this.test?.missingScopes);
    }

    /**
     * Shows the newest test; one that is still queued is waited for
     *
     * @method open
     * @return {Promise}
     */
    async open() {
        let run = ++this.run;
        try {
            let latest = await this.integrationConnectionTest.latest(this.args.connection);
            if (this.stale(run) || !latest) {
                return;
            }
            this.test = latest;
            this.gaveUp = false;
            let age = Date.now() - new Date(latest.dateCreated).getTime();
            // a row queued longer than the give-up window is a lost job, not a live test
            if (latest.status === 'queued' && !(age >= TEST_GIVE_UP_AFTER)) {
                this.waiting = true;
                this.waited = Math.max(0, Number.isFinite(age) ? age : 0);
                this.schedule(run);
            }
        } catch (error) {
            if (!this.stale(run)) {
                this.toasts.show({ text: firstMessage(error) ?? this.intl.t('views.app.integration.connection.test.loadFailed'), kind: 'error' });
            }
        }
    }

    @action
    async start() {
        if (this.waiting || !this.args.canTest) {
            return;
        }
        let run = ++this.run;
        this.waiting = true;
        this.waited = 0;
        this.gaveUp = false;
        try {
            let test = await this.integrationConnectionTest.start(this.args.connection);
            if (this.stale(run)) {
                return;
            }
            this.test = test;
            this.schedule(run);
        } catch (error) {
            if (this.stale(run)) {
                return;
            }
            this.waiting = false;
            this.toasts.show({ text: firstMessage(error) ?? this.intl.t('views.app.integration.connection.test.startFailed'), kind: 'error' });
        }
    }

    schedule(run) {
        this.pollScheduler.schedule(() => this.poll(run), TEST_POLL_INTERVAL);
    }

    /**
     * Re-reads the row once; a result stops the wait, a failed read or a queued row waits for the next turn
     *
     * @method poll
     * @param {Number} run the generation that scheduled it
     * @return {Promise}
     */
    async poll(run) {
        if (this.stale(run)) {
            return;
        }
        try {
            await this.integrationConnectionTest.reread(this.test);
        } catch (error) {
            let status = Number(error?.errors?.[0]?.status);
            if (!this.stale(run) && (status === 403 || status === 404)) {
                this.waiting = false;
                this.toasts.show({ text: firstMessage(error) ?? this.intl.t('views.app.integration.connection.test.loadFailed'), kind: 'error' });
                return;
            }
            // any other failed read is tried again until the time is up
        }
        if (this.stale(run)) {
            return;
        }
        if (this.test.status !== 'queued') {
            this.waiting = false;
            try {
                await this.args.onResult?.(this.test);
            } catch (error) {
                if (!this.stale(run)) {
                    this.toasts.show({ text: firstMessage(error) ?? this.intl.t('views.app.integration.connection.test.loadFailed'), kind: 'error' });
                }
            }
            return;
        }
        this.waited += TEST_POLL_INTERVAL;
        if (this.waited >= TEST_GIVE_UP_AFTER) {
            this.waiting = false;
            this.gaveUp = true;
            return;
        }
        this.schedule(run);
    }

    stale(run) {
        return run !== this.run || isDestroying(this) || isDestroyed(this);
    }
}
