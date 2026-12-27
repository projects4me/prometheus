/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import PrometheusCreateController from 'prometheus/controllers/prometheus/create';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';

/**
 * The areas the limits are grouped by, in display order. The area is the
 * second part of the catalog key (`limits.<area>.<name>`).
 */
const AREAS = ['externalCalls', 'retries', 'circuit', 'concurrency', 'workflowBudgets', 'backpressure'];

/**
 * The controller of the Limits page of the Settings area. Edits the system
 * layer of the reliability limits through a draft per setting; an empty value
 * goes back to the default.
 *
 * @class AppSettingsLimitsController
 * @namespace Prometheus.Controllers
 * @module App.Settings
 * @extends PrometheusCreateController
 */
export default class AppSettingsLimitsController extends PrometheusCreateController {
    /**
     * The toasts service, where the page's messages are posted.
     *
     * @property toasts
     * @type {Prometheus.Services.ToastsService}
     * @public
     */
    @service toasts;

    /**
     * The values being edited, by setting name.
     *
     * @property draft
     * @type Object
     * @public
     */
    @tracked draft = {};

    /**
     * The error of each setting the server refused, by setting name.
     *
     * @property errors
     * @type Object
     * @public
     */
    @tracked errors = {};

    /**
     * The limit settings, in the order the server sent them.
     *
     * @property records
     * @type Array
     * @private
     */
    @tracked records = [];

    /**
     * Whether a save is in progress.
     *
     * @property saving
     * @type Boolean
     * @public
     */
    @tracked saving = false;

    /**
     * The limits grouped by area, each row with its draft value.
     *
     * @property groups
     * @type Array
     * @public
     */
    get groups() {
        let byArea = {};

        this.records.forEach((record) => {
            let area = this._area(record);
            let limit = record.limit || {};
            let layers = (limit.overridableBy || []).join(', ');

            (byArea[area] ??= []).push({
                name: record.name,
                label: record.name,
                placeholder: this.intl.t('views.app.settings.limits.placeholder'),
                value: this.draft[record.name] ?? '',
                unit: limit.unit,
                default: limit.default,
                maximum: limit.maximum,
                effective: limit.effective,
                info: this.intl.t('views.app.settings.limits.info', {
                    layers: layers || this.intl.t('views.app.settings.limits.overridableNone')
                }),
                error: this.errors[record.name]
            });
        });

        return [...AREAS, 'other']
            .filter((area) => byArea[area])
            .map((area) => ({
                area,
                label: this.intl.t(`views.app.settings.limits.area.${area}`),
                rows: byArea[area]
            }));
    }

    /**
     * True when a draft differs from the saved value; blocks navigation.
     *
     * @method isDirty
     * @return {boolean}
     * @public
     */
    get isDirty() {
        return this._changed().length > 0;
    }

    /**
     * Builds the drafts from the loaded settings and clears the errors.
     *
     * @method loadSettings
     * @param {Array} settings
     * @public
     */
    loadSettings(settings) {
        let draft = {};

        settings.forEach((record) => {
            draft[record.name] = record.settingValue ?? '';
        });

        this.records = settings;
        this.draft = draft;
        this.errors = {};
    }

    /**
     * Sets the draft of one setting.
     *
     * @method setValue
     * @param {String} name
     * @param {Event|String} event
     * @protected
     */
    @action setValue(name, event) {
        let value = typeof event === 'string' ? event : event.target.value;
        this.draft = { ...this.draft, [name]: value };

        if (this.errors[name]) {
            this.errors = { ...this.errors, [name]: undefined };
        }
    }

    /**
     * Saves the settings that changed, one request each. A refusal (422 above
     * the maximum) is shown on its row and the other rows are still saved.
     *
     * @method saveLimits
     * @protected
     */
    @action async saveLimits() {
        let changed = this._changed();
        let errors = {};

        if (this.saving || changed.length === 0) {
            return false;
        }

        this.saving = true;

        for (let record of changed) {
            let value = (this.draft[record.name] ?? '').trim();

            if (value !== '' && !/^\d+$/.test(value)) {
                errors[record.name] = this.intl.t('views.app.settings.limits.notNumber');
                continue;
            }

            record.settingValue = value === '' ? null : value;

            try {
                await record.save();
            } catch (error) {
                record.rollbackAttributes();
                errors[record.name] = this._refusal(record, error);
            }

            if (this.isDestroying || this.isDestroyed) {
                return false;
            }
        }

        this.saving = false;
        this.draft = Object.fromEntries(this.records.map((record) => [
            record.name,
            errors[record.name] ? (this.draft[record.name] ?? '') : (record.settingValue ?? '')
        ]));
        this.errors = errors;

        if (Object.keys(errors).length === 0) {
            this.toasts.show({ kind: 'success', text: this.intl.t('views.app.settings.limits.saved') });
        } else {
            this.toasts.show({ kind: 'error', text: this.intl.t('views.app.settings.limits.saveFailed') });
        }

        return false;
    }

    /**
     * Discards the unsaved changes.
     *
     * @method cancelLimits
     * @protected
     */
    @action cancelLimits() {
        if (this.saving) {
            return;
        }

        this.loadSettings(this.records);
    }

    /**
     * The records whose draft differs from the saved value.
     *
     * @method _changed
     * @return {Array}
     * @private
     */
    _changed() {
        return this.records.filter((record) => (this.draft[record.name] ?? '') !== (record.settingValue ?? ''));
    }

    /**
     * The area a setting is shown under.
     *
     * @method _area
     * @param {Object} record
     * @return {String}
     * @private
     */
    _area(record) {
        let area = (record.name || '').split('.')[1];
        return AREAS.includes(area) ? area : 'other';
    }

    /**
     * The message of a refused save: above the maximum on a 422, else the generic one.
     *
     * @method _refusal
     * @param {Object} record
     * @param {Object} error
     * @return {String}
     * @private
     */
    _refusal(record, error) {
        // the adapter turns a 422 into an error titled 'Unprocessable Entity' (it drops the status)
        if (error?.errors?.[0]?.title === 'Unprocessable Entity') {
            let detail = error.errors[0].detail;

            if (detail && detail !== error.errors[0].title) {
                return detail;
            }

            return this.intl.t('views.app.settings.limits.aboveMaximum', { maximum: record.limit?.maximum ?? '' });
        }

        return this.intl.t('views.app.settings.limits.saveFailed');
    }
}
