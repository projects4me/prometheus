/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import ENV from 'prometheus/config/environment';
import {
    buildPayload,
    connectorFields,
    hasTriggers,
    initialValues,
    missingRequired,
    offeredConnectors,
    sortErrors,
    webhookUrl
} from 'prometheus/utils/workspace/connection-form';

/**
 * The value and the message of one form field; the inputs bind to `value` two-way.
 */
class FieldState {
    @tracked value;
    @tracked message = '';

    constructor(value) {
        this.value = value;
    }
}

/**
 * The New connection modal: pick a connector from the catalog, fill the form its descriptor declares, and, for a
 * connector with inbound triggers, see the webhook URL and secret once. The caller opens it with `{{#if}}` and
 * passes `@workspaceId`, `@connectors` (the catalog), `@catalogState` (`loading`, `ready` or `error`),
 * `@onRetry`, `@onClose` and `@onCreated` (called after a connection was created).
 *
 * @class IntegrationNewConnectionModalComponent
 * @namespace Prometheus.Components.Integration
 * @extends Component
 */
export default class IntegrationNewConnectionModalComponent extends Component {
    @service integrationConnectionCreate;
    @service toasts;
    @service intl;

    /**
     * The step on screen: `catalog`, `form` or `done`
     *
     * @property step
     * @type String
     */
    @tracked step = 'catalog';

    /**
     * The chosen connector
     *
     * @property connector
     * @type Object
     */
    @tracked connector = null;

    /**
     * The connection name field and the connector's fields, `{ ...field, state }`
     *
     * @property nameState
     * @type FieldState
     */
    @tracked nameState = new FieldState('');
    @tracked fields = [];

    /**
     * Messages of a failed save that belong to no field
     *
     * @property errors
     * @type String[]
     */
    @tracked errors = [];

    /**
     * Whether a save is in flight
     *
     * @property saving
     * @type Boolean
     */
    @tracked saving = false;

    /**
     * What the create response carried: `{ id, url, secret }`; lives in this component only
     *
     * @property created
     * @type Object
     */
    @tracked created = null;

    get offered() {
        return offeredConnectors(this.args.connectors);
    }

    get stepTitle() {
        if (this.step === 'form') {
            return { key: 'views.app.integration.new.title.form', params: { name: this.connector.name } };
        }
        return { key: `views.app.integration.new.title.${this.step}` };
    }

    get catalogEmpty() {
        return this.args.catalogState === 'ready' && !this.offered.length;
    }

    /**
     * The URL to paste on the remote side
     *
     * @property hookUrl
     * @type String
     */
    get hookUrl() {
        return this.created?.url ?? '';
    }

    @action
    chooseConnector(connector) {
        let values = initialValues(connector);
        this.connector = connector;
        this.nameState = new FieldState(values.name);
        this.fields = connectorFields(connector).map((field) => ({ ...field, state: new FieldState(values.fields[field.name]) }));
        this.errors = [];
        this.step = 'form';
    }

    @action
    back() {
        this.step = 'catalog';
        return false;
    }

    @action
    setSwitch(field, event) {
        field.state.value = event.target.checked;
    }

    @action
    async create() {
        if (this.saving) {
            return false;
        }
        this.errors = [];
        let all = [this.nameState, ...this.fields.map((field) => field.state)];
        all.forEach((state) => (state.message = ''));
        let missing = missingRequired(this.connector, { name: this.nameState.value, fields: Object.fromEntries(this.fields.map((field) => [field.name, field.state.value])) });
        if (missing.length) {
            this.showMessages(Object.fromEntries(missing.map((key) => [key, this.intl.t('views.app.integration.new.required')])));
            return false;
        }
        this.saving = true;
        try {
            let { config, credentials } = buildPayload(this.connector, Object.fromEntries(this.fields.map((field) => [field.name, field.state.value])));
            let result = await this.integrationConnectionCreate.create({
                workspaceId: this.args.workspaceId,
                connectorKey: this.connector.key,
                connectorVersion: this.connector.version,
                name: this.nameState.value.trim(),
                config,
                credentials
            });
            if (this.gone) {
                return false;
            }
            this.args.onCreated?.(result);
            if (hasTriggers(this.connector) && result.hookUrl) {
                this.created = { url: webhookUrl(ENV.api.host, result.hookUrl), secret: result.hookSecret };
                // the typed credentials are no longer needed
                this.fields = [];
                this.nameState = new FieldState('');
                this.step = 'done';
                return false;
            }
            return true;
        } catch (error) {
            if (!this.gone) {
                this.showErrors(sortErrors(error));
            }
            return false;
        } finally {
            if (!this.gone) {
                this.saving = false;
            }
        }
    }

    showMessages(messages) {
        this.nameState.message = messages.name ?? '';
        this.fields.forEach((field) => {
            field.state.message = messages[`${field.secret ? 'credentials' : 'config'}.${field.name}`] ?? '';
        });
    }

    showErrors({ fields, general, forbidden }) {
        this.showMessages(fields);
        let errors = [...general];
        if (forbidden) {
            errors = [this.intl.t('views.app.integration.new.forbidden')];
        } else if (!Object.keys(fields).length && !errors.length) {
            errors = [this.intl.t('views.app.integration.new.saveFailed')];
        }
        this.errors = errors;
    }

    @action
    async copy(value) {
        try {
            await navigator.clipboard.writeText(value);
            this.toasts.show({ text: this.intl.t('views.app.integration.new.copied'), kind: 'success' });
        } catch {
            this.toasts.show({ text: this.intl.t('views.app.integration.new.copyFailed'), kind: 'error' });
        }
    }

    get gone() {
        return isDestroying(this) || isDestroyed(this);
    }
}
