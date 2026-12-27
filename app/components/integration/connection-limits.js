/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import { buildLimits, limitEntries, limitErrors } from 'prometheus/utils/workspace/connection-limits';

/**
 * The Limits box of the connection page: each limit the connection may override with its value in effect and the
 * layer it comes from, an override input and a reset to inherited. Save PATCHes `limits`; Gaia's 422 messages show
 * on the limit they name. A failed save rolls the record back (admin service) and keeps what was typed.
 *
 * @class IntegrationConnectionLimitsComponent
 * @namespace Prometheus.Components.Integration
 * @extends Component
 *
 * @param {Integrationconnection} connection
 * @param {Boolean} canEdit
 */
export default class IntegrationConnectionLimitsComponent extends Component {
    @service integrationConnectionAdmin;
    @service intl;
    @service toasts;

    /** What was typed, by limit name; a limit not in it shows the saved override */
    @tracked drafts = {};
    @tracked errors = {};
    @tracked general = [];
    @tracked saving = false;

    /** The connection the drafts belong to: the page reuses this component when another connection loads */
    draftsFor = this.args.connection?.id;

    get entries() {
        this.resetForOtherConnection();
        return limitEntries(this.args.connection);
    }

    get rows() {
        return this.entries.map((entry) => ({
            ...entry,
            label: entry.name,
            value: this.drafts[entry.name] ?? entry.override,
            placeholder: this.intl.t('views.app.integration.connection.limits.inherited'),
            info: this.intl.t('views.app.integration.connection.limits.info'),
            source: this.layerLabel(entry.source),
            error: this.errors[entry.name]
        }));
    }

    resetForOtherConnection() {
        let id = this.args.connection?.id;
        if (id !== this.draftsFor) {
            this.draftsFor = id;
            Promise.resolve().then(() => {
                if (!this.gone) {
                    this.cancel();
                }
            });
        }
    }

    layerLabel(source) {
        let key = `views.app.integration.connection.limits.layer.${source}`;
        return source && this.intl.exists(key) ? this.intl.t(key) : source;
    }

    get isDirty() {
        return this.entries.some((entry) => this.drafts[entry.name] !== undefined && this.drafts[entry.name].trim() !== (entry.override ?? '').toString().trim());
    }

    get canSave() {
        return this.args.canEdit && this.isDirty && !this.saving;
    }

    @action
    setValue(name, event) {
        this.drafts = { ...this.drafts, [name]: event.target.value };
        this.errors = { ...this.errors, [name]: undefined };
    }

    @action
    reset(name) {
        this.drafts = { ...this.drafts, [name]: '' };
        this.errors = { ...this.errors, [name]: undefined };
    }

    @action
    cancel() {
        this.drafts = {};
        this.errors = {};
        this.general = [];
    }

    @action
    async save() {
        if (!this.canSave) {
            return;
        }
        let values = Object.fromEntries(this.entries.map((entry) => [entry.name, this.drafts[entry.name] ?? entry.override]));
        let { limits, errors } = buildLimits(values);
        if (Object.keys(errors).length) {
            this.errors = Object.fromEntries(Object.keys(errors).map((name) => [name, this.intl.t('views.app.settings.limits.notNumber')]));
            return;
        }
        this.saving = true;
        this.errors = {};
        this.general = [];
        try {
            await this.integrationConnectionAdmin.saveLimits(this.args.connection, limits);
            if (!this.gone) {
                this.drafts = {};
                this.toasts.show({ kind: 'success', text: this.intl.t('views.app.integration.connection.limits.saved') });
            }
        } catch (error) {
            if (!this.gone) {
                this.showErrors(limitErrors(error, this.entries.map((entry) => entry.name)));
            }
        } finally {
            if (!this.gone) {
                this.saving = false;
            }
        }
    }

    showErrors({ fields, general, forbidden }) {
        this.errors = fields;
        let messages = [...general];
        if (forbidden) {
            messages = [this.intl.t('views.app.integration.connection.forbidden')];
        } else if (!Object.keys(fields).length && !messages.length) {
            messages = [this.intl.t('views.app.integration.connection.limits.saveFailed')];
        }
        this.general = messages;
    }

    get gone() {
        return isDestroying(this) || isDestroyed(this);
    }
}
