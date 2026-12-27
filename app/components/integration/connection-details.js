/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import { buildPayload, sortErrors } from 'prometheus/utils/workspace/connection-form';
import { detailFields } from 'prometheus/utils/workspace/connection-page';

class FieldState {
    @tracked value;
    @tracked message = '';

    constructor(value) {
        this.value = value;
    }
}

/**
 * The Details box of the connection page: the key-value list and, after Edit, the connection form in place. Secrets
 * show as set or not set and are write-only: an empty one keeps the stored secret. A failed save keeps the form
 * and what was typed; the record itself is rolled back by the admin service.
 *
 * @class IntegrationConnectionDetailsComponent
 * @namespace Prometheus.Components.Integration
 * @extends Component
 *
 * @param {Integrationconnection} connection
 * @param {Object} connector the catalog entry, or undefined when its version left the catalog
 * @param {User} owner
 * @param {Boolean} canEdit
 */
export default class IntegrationConnectionDetailsComponent extends Component {
    @service integrationConnectionAdmin;
    @service intl;

    @tracked editing = false;
    @tracked saving = false;
    @tracked nameState = new FieldState('');
    @tracked fields = [];
    @tracked errors = [];

    get rows() {
        return detailFields(this.args.connector, this.args.connection);
    }

    /**
     * The connector's fields are editable only while it is in the catalog
     *
     * @property canEdit
     * @type Boolean
     */
    get canEdit() {
        return Boolean(this.args.canEdit && this.args.connector);
    }

    @action
    edit() {
        this.nameState = new FieldState(this.args.connection.name ?? '');
        this.fields = detailFields(this.args.connector, this.args.connection).map((field) => ({
            ...field,
            state: new FieldState(field.secret ? '' : (field.value ?? (field.kind === 'switch' ? false : '')))
        }));
        this.errors = [];
        this.editing = true;
    }

    @action
    cancel() {
        this.editing = false;
        this.fields = [];
    }

    @action
    setSwitch(field, event) {
        field.state.value = event.target.checked;
    }

    @action
    async save() {
        if (this.saving) {
            return;
        }
        this.errors = [];
        [this.nameState, ...this.fields.map((field) => field.state)].forEach((state) => (state.message = ''));
        if (!this.validate()) {
            return;
        }
        this.saving = true;
        try {
            let { config, credentials } = buildPayload(this.args.connector, Object.fromEntries(this.fields.map((field) => [field.name, field.state.value])));
            await this.integrationConnectionAdmin.save(this.args.connection, { name: this.nameState.value.trim(), config, credentials });
            if (!this.gone) {
                this.editing = false;
                this.fields = [];
            }
        } catch (error) {
            if (!this.gone) {
                this.showErrors(sortErrors(error));
            }
        } finally {
            if (!this.gone) {
                this.saving = false;
            }
        }
    }

    /**
     * Required fields must be filled; a secret that is already set may stay empty
     *
     * @method validate
     * @return {Boolean}
     */
    validate() {
        let required = this.intl.t('views.app.integration.new.required');
        let ok = true;
        if (!this.nameState.value.trim()) {
            this.nameState.message = required;
            ok = false;
        }
        this.fields.forEach((field) => {
            let blank = (typeof field.state.value === 'string' && !field.state.value.trim()) || field.state.value === '' || field.state.value === null || field.state.value === undefined;
            if (field.required && field.kind !== 'switch' && blank && !(field.secret && field.isSet)) {
                field.state.message = required;
                ok = false;
            }
        });
        return ok;
    }

    showErrors({ fields, general, forbidden }) {
        this.nameState.message = fields.name ?? '';
        this.fields.forEach((field) => {
            field.state.message = fields[`${field.secret ? 'credentials' : 'config'}.${field.name}`] ?? '';
        });
        let errors = [...general];
        if (forbidden) {
            errors = [this.intl.t('views.app.integration.connection.forbidden')];
        } else if (!Object.keys(fields).length && !errors.length) {
            errors = [this.intl.t('views.app.integration.connection.saveFailed')];
        }
        this.errors = errors;
    }

    get gone() {
        return isDestroying(this) || isDestroyed(this);
    }
}
