/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isPending, readBaseline } from 'prometheus/utils/capacity/calibration';

const POLL_MS = 2000;
const GIVE_UP_MS = 120000;
const MAX_POLL_FAILURES = 3;

/**
 * The Server capacity box of the Limits page: the baseline of the latest finished calibration, and a button that
 * runs a new one and follows it until it is done, skipped or failed.
 *
 * @class SettingsCapacityBaselineComponent
 * @namespace Prometheus.Components
 * @extends Component
 */
export default class SettingsCapacityBaselineComponent extends Component {
    @service store;
    @service acl;

    /**
     * The newest calibration, whatever its status.
     *
     * @property latest
     * @type Prometheus.Models.Capacitycalibration
     * @public
     */
    @tracked latest = null;

    /**
     * The newest finished calibration, the one whose numbers are shown.
     *
     * @property baselineRecord
     * @type Prometheus.Models.Capacitycalibration
     * @private
     */
    @tracked baselineRecord = null;

    /**
     * @property loading
     * @type Boolean
     * @public
     */
    @tracked loading = true;

    /**
     * Whether the calibrations could not be read or started.
     *
     * @property failed
     * @type Boolean
     * @public
     */
    @tracked failed = false;

    /**
     * Whether the polling gave up before Gaia finished.
     *
     * @property gaveUp
     * @type Boolean
     * @public
     */
    @tracked gaveUp = false;

    /**
     * Whether a calibration is being created.
     *
     * @property starting
     * @type Boolean
     * @private
     */
    @tracked starting = false;

    constructor() {
        super(...arguments);

        if (this.acl.checkAccess('capacitycalibration.read')) {
            this._load();
        }
    }

    /**
     * The numbers of the latest finished calibration.
     *
     * @property baseline
     * @type Object
     * @public
     */
    get baseline() {
        return this.baselineRecord ? readBaseline(this.baselineRecord.result) : null;
    }

    /**
     * The status shown under the baseline when the newest calibration is not a finished one.
     *
     * @property notice
     * @type String
     * @public
     */
    get notice() {
        let status = this.latest?.status;
        return status && status !== 'done' ? status : null;
    }

    /**
     * @property isRunning
     * @type Boolean
     * @public
     */
    get isRunning() {
        return isPending(this.latest?.status) && !this.gaveUp;
    }

    /**
     * Creates a calibration and follows it.
     *
     * @method run
     * @protected
     */
    @action async run() {
        if (this.isRunning || this.starting) {
            return;
        }

        this.starting = true;
        this.failed = false;
        this.gaveUp = false;

        let record = null;

        try {
            record = this.store.createRecord('capacitycalibration');
            await record.save();

            if (this._gone()) {
                return;
            }

            this.latest = record;
            this.starting = false;
            await this._follow(record);
        } catch {
            if (record?.isNew) {
                record.unloadRecord();
            }

            if (!this._gone()) {
                this.failed = true;
            }
        } finally {
            if (!this._gone()) {
                this.starting = false;
            }
        }
    }

    /**
     * Reads the newest calibration, and the newest finished one when that is another.
     *
     * @method _load
     * @private
     */
    async _load() {
        try {
            let newest = (await this._query()).at(0) ?? null;
            let done = newest;

            if (newest && newest.status !== 'done') {
                done = (await this._query('(Capacitycalibration.status : done)')).at(0) ?? null;
            }

            if (this._gone()) {
                return;
            }

            this.latest = newest;
            this.baselineRecord = done?.status === 'done' ? done : null;
            this.loading = false;

            if (newest && isPending(newest.status)) {
                await this._follow(newest);
            }
        } catch {
            if (!this._gone()) {
                this.failed = true;
                this.loading = false;
            }
        }
    }

    /**
     * @method _query
     * @param {String} [query]
     * @return {Promise<Array>}
     * @private
     */
    async _query(query) {
        let records = await this.store.query('capacitycalibration', {
            ...(query ? { query } : {}),
            sort: 'Capacitycalibration.dateCreated',
            order: 'DESC',
            limit: 1
        });

        return records.slice();
    }

    /**
     * Polls the calibration until it leaves queued and running, fails to be read three times or takes too long.
     *
     * @method _follow
     * @param {Prometheus.Models.Capacitycalibration} record
     * @private
     */
    async _follow(record) {
        let startedAt = Date.now();
        let failures = 0;

        while (isPending(record.status)) {
            await new Promise((resolve) => setTimeout(resolve, POLL_MS));

            if (this._gone()) {
                return;
            }

            try {
                record = await this.store.findRecord('capacitycalibration', record.id, { reload: true });
                failures = 0;
            } catch {
                failures++;
            }

            if (this._gone()) {
                return;
            }

            if (failures >= MAX_POLL_FAILURES || Date.now() - startedAt >= GIVE_UP_MS) {
                this.gaveUp = true;
                return;
            }
        }

        this.latest = record;

        if (record.status === 'done') {
            this.baselineRecord = record;
        }
    }

    /**
     * @method _gone
     * @return {Boolean}
     * @private
     */
    _gone() {
        return this.isDestroying || this.isDestroyed;
    }
}
