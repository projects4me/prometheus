import { module, test } from 'qunit';
import {
    effectiveActionValue,
    effectiveFieldMode,
    resolveResolutionMode
} from 'prometheus/utils/acl/effective-permission';

module('Unit | Utility | acl/effective-permission', function () {
    test('the resolution mode is permissive unless the settings say restrictive', function (assert) {
        assert.strictEqual(resolveResolutionMode(undefined), 'permissive');
        assert.strictEqual(resolveResolutionMode({}), 'permissive');
        assert.strictEqual(resolveResolutionMode({ resolutionMode: 'permissive' }), 'permissive');
        assert.strictEqual(resolveResolutionMode({ resolutionMode: 'restrictive' }), 'restrictive');
    });

    test('a stored action value wins over the mode', function (assert) {
        assert.strictEqual(effectiveActionValue(0, 'permissive'), '0');
        assert.strictEqual(effectiveActionValue('0', 'permissive'), '0');
        assert.strictEqual(effectiveActionValue('2', 'restrictive'), '2');
        assert.strictEqual(effectiveActionValue(1, 'restrictive'), '1');
    });

    test('an action without a row follows the mode', function (assert) {
        assert.strictEqual(effectiveActionValue('', 'permissive'), '1');
        assert.strictEqual(effectiveActionValue(null, 'permissive'), '1');
        assert.strictEqual(effectiveActionValue('', 'restrictive'), '0');
        assert.strictEqual(effectiveActionValue(undefined, 'restrictive'), '0');
    });

    test('a field mode without a row follows the mode', function (assert) {
        assert.strictEqual(effectiveFieldMode('none', 'permissive'), 'none');
        assert.strictEqual(effectiveFieldMode('read', 'restrictive'), 'read');
        assert.strictEqual(effectiveFieldMode('', 'permissive'), 'write');
        assert.strictEqual(effectiveFieldMode('', 'restrictive'), 'none');
    });
});
