/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { isDestroyed, isDestroying } from '@ember/destroyable';
import ENV from 'prometheus/config/environment';
import { webhookUrl } from 'prometheus/utils/workspace/connection-form';
import { firstMessage } from 'prometheus/utils/workspace/connection-page';

/**
 * The Webhook box of the connection page (connectors with inbound triggers): the events the connector accepts, its
 * setup steps and Rotate secret. Gaia keeps only a hash of the secret, so the new URL shows once, in this
 * component's state, and is gone when the page is left or the box is dismissed.
 *
 * @class IntegrationConnectionWebhookComponent
 * @namespace Prometheus.Components.Integration
 * @extends Component
 *
 * @param {Integrationconnection} connection
 * @param {Object} connector the catalog entry
 * @param {Boolean} canRotate
 */
export default class IntegrationConnectionWebhookComponent extends Component {
    @service integrationConnectionAdmin;
    @service confirmPrompt;
    @service toasts;
    @service intl;

    /**
     * The rotated hook, `{ url, secret }`, until the user dismisses it
     *
     * @property revealed
     * @type Object
     */
    @tracked revealed = null;

    @tracked rotating = false;

    get steps() {
        return this.args.connector?.webhookSetup ?? [];
    }

    get events() {
        return (this.args.connector?.triggers ?? []).map((trigger) => trigger.eventType);
    }

    /**
     * Whether Gaia holds a secret; a response without the flag counts as set
     *
     * @property isSet
     * @type Boolean
     */
    get isSet() {
        return this.args.connection.hookSet !== false;
    }

    @action
    async rotate() {
        if (this.rotating) {
            return;
        }
        this.rotating = true;
        let confirmed = await this.confirmPrompt.ask({
            message: 'views.app.integration.connection.webhook.rotateConfirm',
            messageParams: { name: this.args.connector?.name ?? this.args.connection.connectorKey },
            confirmLabel: 'views.app.integration.connection.webhook.rotateAction',
            closeLabel: 'global.form.cancel'
        });
        if (!confirmed || this.gone) {
            if (!this.gone) {
                this.rotating = false;
            }
            return;
        }
        try {
            let { hookUrl, hookSecret } = await this.integrationConnectionAdmin.rotate(this.args.connection);
            if (!hookUrl || !hookSecret) {
                throw new Error('rotate returned no secret');
            }
            if (!this.gone) {
                this.revealed = { url: webhookUrl(ENV.api.host, hookUrl), secret: hookSecret };
            }
        } catch (error) {
            this.toasts.show({ text: firstMessage(error) ?? this.intl.t('views.app.integration.connection.webhook.rotateFailed'), kind: 'error' });
        } finally {
            if (!this.gone) {
                this.rotating = false;
            }
        }
    }

    @action
    dismiss() {
        this.revealed = null;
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
