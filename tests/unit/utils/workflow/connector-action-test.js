/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { inputsOf, missingInputsOf } from 'prometheus/utils/workflow/connector-action';

module('Unit | Utility | workflow/connector-action', function () {
    const operation = {
        inputSchema: {
            required: ['summary'],
            properties: {
                summary: { type: 'string', title: 'Summary', description: 'The summary' },
                project: { type: 'string', 'x-options': { dependsOn: 'site' } },
                site: {}
            }
        }
    };

    test('inputsOf returns title, description, type, required and options of each property', function (assert) {
        let [summary, project, site] = inputsOf(operation);
        assert.deepEqual(summary, { name: 'summary', title: 'Summary', description: 'The summary', type: 'string', required: true, hasOptions: false, choices: [], dependsOn: null });
        assert.strictEqual(project.title, 'project', 'the title falls back to the name');
        assert.true(project.hasOptions);
        assert.strictEqual(project.dependsOn, 'site');
        assert.false(site.required);
    });

    test('inputsOf reads the enum of a property as its choices', function (assert) {
        let [kind] = inputsOf({ inputSchema: { properties: { kind: { enum: ['Bug', 5] } } } });
        assert.deepEqual(kind.choices, ['Bug', '5']);
    });

    test('missingInputsOf lists the required inputs left empty', function (assert) {
        assert.deepEqual(missingInputsOf(operation, {}), ['summary']);
        assert.deepEqual(missingInputsOf(operation, { summary: '{issue.subject}' }), []);
    });

    test('missingInputsOf treats blank, whitespace and null as empty, and keeps 0', function (assert) {
        assert.deepEqual(missingInputsOf(operation, { summary: '  ' }), ['summary']);
        assert.deepEqual(missingInputsOf(operation, { summary: null }), ['summary']);
        assert.deepEqual(missingInputsOf(operation, { summary: 0 }), []);
        assert.deepEqual(missingInputsOf(operation, undefined), ['summary']);
    });

    test('inputsOf and missingInputsOf cope with no operation, no schema and no required list', function (assert) {
        assert.deepEqual(inputsOf(undefined), []);
        assert.deepEqual(missingInputsOf(null, {}), []);
        assert.deepEqual(inputsOf({ inputSchema: { properties: { a: {} } } }).map(({ required }) => required), [false]);
    });
});
