/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { buildModuleActions, buildModuleFields } from 'prometheus/mirage/helpers/acl-settings';

module('Unit | Role permissions | labels', function (hooks) {
	setupTest(hooks);

	test('every module of the permission catalog has a module label', function (assert) {
		const intl = this.owner.lookup('service:intl');
		buildModuleActions().forEach(({ module: name }) => {
			const key = `views.app.role.tabs.permission.modules.${name}`;
			assert.true(intl.exists(key), `${key} exists`);
		});
	});

	test('every field of the permission catalog has a field label', function (assert) {
		const intl = this.owner.lookup('service:intl');
		const aliases = { conversationroom: 'conversation' };
		buildModuleFields().forEach(({ module: name, fields }) => {
			fields.forEach(({ field }) => {
				const keys = [
					`views.app.${aliases[name] || name}.fields.${field}`,
					`views.app.role.tabs.permission.labels.${name}.${field}`
				];
				assert.true(
					keys.some((key) => intl.exists(key)),
					`${name}.${field} has a label`
				);
			});
		});
	});
});
