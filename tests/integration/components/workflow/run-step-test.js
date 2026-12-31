/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { setupMirage } from 'ember-cli-mirage/test-support';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import Service from '@ember/service';
import { Response } from 'miragejs';

module('Integration | Component | workflow/run-step', function (hooks) {
    setupRenderingTest(hooks);
    setupMirage(hooks);

    hooks.beforeEach(function () {
        let test = this;
        test.allowed = ['integrationdelivery.read'];
        test.owner.register(
            'service:acl',
            class extends Service {
                checkAccess(context) {
                    return test.allowed.includes(context);
                }
            }
        );
        test.step = {
            id: '7',
            sequence: 2,
            kind: 'issue.created',
            status: 'completed',
            attempts: 2,
            errorClass: null,
            inputs: { subject: 'Hi', token: '********', nested: { list: [1, 2] } },
            outputs: { ok: true }
        };
    });

    test('a completed step is closed until it is selected, then shows its inputs and outputs as trees', async function (assert) {
        await render(hbs`<Workflow::RunStep @step={{this.step}} />`);
        assert.dom('[data-step-detail]').doesNotExist();

        await click('[data-step-toggle]');

        assert.dom('[data-step-inputs]').includesText('subject').includesText('Hi').includesText('********');
        assert.dom('[data-step-inputs]').doesNotIncludeText('secret');
        assert.dom('[data-step-outputs]').includesText('ok');
        assert.dom('[data-step-attempts]').exists();
    });

    test('a failed step is open with its error class', async function (assert) {
        this.step = { ...this.step, status: 'failed', errorClass: 'permanent', error: 'Boom' };
        await render(hbs`<Workflow::RunStep @step={{this.step}} />`);

        assert.dom('[data-step-detail]').exists();
        assert.dom('[data-step-error-class="permanent"]').exists();
        assert.dom('[data-step-error]').includesText('Boom');
    });

    test('it lists the deliveries of the step for a user who may read them', async function (assert) {
        this.server.create('integrationdelivery', { stepId: '7', operation: 'createTicket', outcome: 'success', httpStatus: 201, durationMs: 120, remoteRequestId: 'req-1' });
        this.server.create('integrationdelivery', { stepId: '8', operation: 'other', outcome: 'success' });
        await render(hbs`<Workflow::RunStep @step={{this.step}} />`);
        await click('[data-step-toggle]');

        assert.dom('[data-step-deliveries]').exists();
        assert.dom('[data-delivery-operation]').exists({ count: 1 });
        assert.dom('[data-delivery-operation]').hasText('createTicket');
        assert.dom('[data-delivery-http-status]').hasText('201');
        assert.dom('[data-delivery-remote-id]').hasText('req-1');
    });

    test('it does not ask for deliveries without the permission', async function (assert) {
        this.allowed = [];
        let asked = 0;
        this.server.get('/integrationdelivery', () => {
            asked++;
            return { data: [] };
        });
        await render(hbs`<Workflow::RunStep @step={{this.step}} />`);
        await click('[data-step-toggle]');

        assert.strictEqual(asked, 0);
        assert.dom('[data-step-deliveries]').doesNotExist();
    });

    test('a failed deliveries load shows a retry that recovers', async function (assert) {
        let fail = true;
        this.server.get('/integrationdelivery', schema => {
            if (fail) {
                return new Response(500, {}, { errors: [] });
            }
            return schema.integrationdeliveries.all();
        });
        this.server.create('integrationdelivery', { stepId: '7', operation: 'createTicket', outcome: 'success' });
        await render(hbs`<Workflow::RunStep @step={{this.step}} />`);
        await click('[data-step-toggle]');
        assert.dom('[data-step-deliveries-failed]').exists();

        fail = false;
        await click('[data-step-deliveries-retry]');

        assert.dom('[data-step-deliveries-failed]').doesNotExist();
        assert.dom('[data-delivery-operation]').hasText('createTicket');
    });

    test('a switch step lists what each case compared and the case taken', async function (assert) {
        this.step = {
            ...this.step, kind: 'switch', port: 'default',
            outputs: {
                cases: [{ port: 'prom', label: 'Prometheus', matched: false, conditions: [
                    { field: 'event.issue.project', operator: 'equals', expected: 'Prometheus', actual: 'Gaia', held: false }
                ] }],
                port: 'default'
            }
        };
        await render(hbs`<Workflow::RunStep @step={{this.step}} />`);
        await click('[data-step-toggle]');

        assert.dom('[data-comparison-condition]').includesText('Not held').includesText('equals');
        assert.dom('[data-comparison-expected]').hasText('Prometheus');
        assert.dom('[data-comparison-actual]').hasText('Gaia');
        assert.dom('[data-comparison-result]').includesText('default');
    });

    test('a filter step shows passed or stopped', async function (assert) {
        this.step = {
            ...this.step, kind: 'filter',
            outputs: { conditions: [{ field: 'a', operator: 'equals', expected: 1, actual: 1, held: true }], passed: true, port: 'pass' }
        };
        await render(hbs`<Workflow::RunStep @step={{this.step}} />`);
        await click('[data-step-toggle]');

        assert.dom('[data-comparison-condition][data-held="true"]').includesText('Held');
        assert.dom('[data-comparison-result]').includesText('Passed');
    });

    test('a step recorded without comparisons shows nothing extra', async function (assert) {
        this.step = { ...this.step, kind: 'switch', outputs: { port: 'default' } };
        await render(hbs`<Workflow::RunStep @step={{this.step}} />`);
        await click('[data-step-toggle]');

        assert.dom('[data-step-comparison]').doesNotExist();
    });
});
