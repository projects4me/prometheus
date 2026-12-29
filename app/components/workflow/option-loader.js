/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import { TEST_SLOW_AFTER } from 'prometheus/utils/workspace/connection-test';
import { cacheKey, contextOf } from 'prometheus/utils/workflow/option-list';

/**
 * Loads the remote choices of one connector action field and hands the state to its block: `idle` (the field has no
 * remote choices), `missing` (a field it depends on has no fixed value yet), `loading`, `ready` or `failed`. The
 * latest request wins: a result for an older context is dropped. Polling stops when the component is destroyed.
 *
 * @class OptionLoader
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {Object} connection the Integrationconnection record
 * @argument {String} operation the operation's name
 * @argument {Object} property the input: { name, hasOptions, dependsOn }
 * @argument {Boolean} locked hides Refresh
 * @argument {Object} inputs the step's inputs, name => value, the context is read from
 */
export default class OptionLoaderComponent extends Component {
    @service integrationOptionList;

    @tracked status = 'idle';
    @tracked options = [];
    @tracked message = '';
    @tracked slow = false;
    @tracked truncated = false;

    run = 0;

    /**
     * What the request needs from the other inputs
     *
     * @property needs
     * @type Object
     * @public
     */
    get needs() {
        return contextOf(this.args.property?.dependsOn, this.args.inputs);
    }

    /**
     * Changes when the request does, so the block loads again
     *
     * @property requestKey
     * @type String
     * @public
     */
    get requestKey() {
        let { connection, operation, property } = this.args;
        if (!property?.hasOptions || !connection) {
            return '';
        }
        return this.needs.missing.length ? `missing:${this.needs.missing.join(',')}` : cacheKey(connection.id, operation, property.name, this.needs.context);
    }

    /**
     * The names of the inputs still to be picked first
     *
     * @property missing
     * @type String[]
     * @public
     */
    get missing() {
        return this.status === 'missing' ? this.needs.missing : [];
    }

    /**
     * The titles of the missing inputs, for the message
     *
     * @property missingNames
     * @type String
     * @public
     */
    get missingNames() {
        return this.missing.join(', ');
    }

    /**
     * Loads for the current request; a request for the same key reads the cache
     *
     * @method sync
     * @param {Boolean} [refresh] skip the cache
     * @return {Promise}
     * @public
     */
    @action
    async sync(refresh = false) {
        let run = ++this.run;
        let { connection, operation, property } = this.args;
        this.slow = false;
        if (!property?.hasOptions || !connection) {
            this.status = 'idle';
            return;
        }
        let { context, missing } = this.needs;
        if (missing.length) {
            this.status = 'missing';
            return;
        }
        this.status = 'loading';
        try {
            let result = await this.integrationOptionList.load(
                { connection, operation, field: property.name, context },
                {
                    refresh: refresh === true,
                    cancelled: () => this.stale(run),
                    onWaited: waited => {
                        if (!this.stale(run)) {
                            this.slow = waited >= TEST_SLOW_AFTER;
                        }
                    }
                }
            );
            if (!this.stale(run)) {
                this.options = result.options;
                this.truncated = result.truncated;
                this.status = 'ready';
            }
        } catch (error) {
            if (!this.stale(run)) {
                this.message = error.message;
                this.status = 'failed';
            }
        }
        if (!this.stale(run)) {
            this.slow = false;
        }
    }

    /**
     * Fetches again, ignoring the cached list
     *
     * @method refresh
     * @public
     */
    @action
    refresh() {
        return this.sync(true);
    }

    stale(run) {
        return run !== this.run || isDestroying(this) || isDestroyed(this);
    }
}
