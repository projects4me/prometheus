/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import Service from '@ember/service';
import EmberObject from '@ember/object';
import { render, click, fillIn } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | issue/quick-create-modal', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		const test = this;
		this.records = [];
		this.owner.register(
			'service:store',
			class extends Service {
				createRecord(model, values) {
					let record = EmberObject.create({ isNew: true, unloaded: false, ...values });
					record.unloadRecord = () => record.set('unloaded', true);
					test.records.push(record);
					return record;
				}
				peekRecord() {
					return null;
				}
			}
		);
		this.owner.register(
			'service:current-user',
			class extends Service {
				user = { id: 'u1' };
			}
		);
		this.owner.register(
			'service:tracked-project',
			class extends Service {
				shortCode = 'aprom';
				getProjectId() {
					return 'p1';
				}
			}
		);
		this.set('statuses', [{ id: 's1', name: 'new' }]);
		this.set('defaults', { statusId: 's1', status: 'new', milestoneId: 'm1', startDate: '2026-12-03' });
		this.set('validateField', () => {});
		this.set('selectStatic', (model, field, value) => model.set(field, value));
		this.set('selectRelated', (model, field, target) => model.set(field, target.value));
		this.set('search', () => {});
		this.set('saved', []);
		this.set('created', []);
		this.set('closed', 0);
		this.set('save', async (name, model, issue) => this.saved.push({ name, model, issue }));
		this.set('onCreated', (issue) => this.created.push(issue));
		this.set('onClose', () => this.set('closed', this.closed + 1));
	});

	const template = hbs`<Issue::QuickCreateModal
		@defaults={{this.defaults}}
		@statuses={{this.statuses}}
		@issueTypes={{this.issueTypes}}
		@validateField={{this.validateField}}
		@selectStatic={{this.selectStatic}}
		@selectRelated={{this.selectRelated}}
		@search={{this.search}}
		@save={{this.save}}
		@onCreated={{this.onCreated}}
		@onClose={{this.onClose}}
	/>`;

	test('the issue starts with the current user and the presets', async function (assert) {
		await render(template);

		let issue = this.records[0];
		assert.dom('[data-field="issue.subject"]').exists();
		assert.strictEqual(issue.owner, 'u1');
		assert.strictEqual(issue.projectId, 'p1');
		assert.strictEqual(issue.statusId, 's1');
		assert.strictEqual(issue.milestoneId, 'm1');
		assert.strictEqual(issue.startDate, '2026-12-03');
	});

	test('Save hands the issue to @save, then @onCreated and @onClose', async function (assert) {
		await render(template);
		await fillIn('[data-field="issue.subject"] input', 'Plan the sprint');
		await click('[data-btn="save"]');

		assert.strictEqual(this.saved.length, 1);
		assert.strictEqual(this.saved[0].name, 'issueCreate');
		assert.strictEqual(this.created[0], this.records[0]);
		assert.strictEqual(this.created[0].subject, 'Plan the sprint');
		assert.strictEqual(this.closed, 1);
	});

	test('a refused save keeps the dialog open and creates nothing', async function (assert) {
		this.set('save', async () => {
			throw new Error('refused');
		});
		await render(template);
		await click('[data-btn="save"]');

		assert.deepEqual(this.created, []);
		assert.strictEqual(this.closed, 0);
		assert.dom('[data-field="issue.subject"]').exists();
	});
});
