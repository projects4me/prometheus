/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { inputErrorsOf } from 'prometheus/utils/workflow/input-errors';

module('Unit | Utility | workflow/input-errors', function () {
    test('it places a message on the input its path names', function (assert) {
        let errors = inputErrorsOf(['config.inputs.summary.expr.concat: unknown function', 'Something else', 'config.inputs.body is invalid']);
        assert.deepEqual(errors, {
            summary: 'config.inputs.summary.expr.concat: unknown function',
            body: 'config.inputs.body is invalid'
        });
    });

    test('it keeps the first message of an input and ignores none', function (assert) {
        assert.deepEqual(inputErrorsOf(['config.inputs.a: one', 'config.inputs.a: two']), { a: 'config.inputs.a: one' });
        assert.deepEqual(inputErrorsOf(undefined), {});
    });
});
