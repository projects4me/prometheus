import { module, test } from 'qunit';
import { parseScopes, waitPhase } from 'prometheus/utils/workspace/connection-test';

module('Unit | Utility | workspace/connection-test', function () {
	test('a wait is running, slow after 5 s and gave up after 60 s', function (assert) {
		assert.strictEqual(waitPhase(0), 'running');
		assert.strictEqual(waitPhase(4000), 'running');
		assert.strictEqual(waitPhase(5000), 'slow');
		assert.strictEqual(waitPhase(58000), 'slow');
		assert.strictEqual(waitPhase(60000), 'gaveUp');
	});

	test('missing scopes are read from an array, a JSON string or a comma list', function (assert) {
		assert.deepEqual(parseScopes(['repo', ' admin:hook ']), ['repo', 'admin:hook']);
		assert.deepEqual(parseScopes('["repo","admin:hook"]'), ['repo', 'admin:hook']);
		assert.deepEqual(parseScopes('repo, admin:hook'), ['repo', 'admin:hook']);
		assert.deepEqual(parseScopes('[]'), []);
		assert.deepEqual(parseScopes(null), []);
		assert.deepEqual(parseScopes('{"a":1}'), []);
	});
});
