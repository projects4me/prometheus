/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import {
    buildAgentOptions,
    diffRecordChanges,
    draftFromRecord,
    formatLimit,
    isDraftDirty,
    mapProjectaiRefusal,
    parseLimit,
    validateDraft,
    validateField
} from 'prometheus/utils/project/ai-settings';

module('Unit | Utility | project/ai-settings', function () {
    test('formatLimit and draftFromRecord handle null, zero, and numeric values', function (assert) {
        assert.strictEqual(formatLimit(null), '');
        assert.strictEqual(formatLimit(undefined), '');
        assert.strictEqual(formatLimit(0), '0');
        assert.strictEqual(formatLimit(12.5), '12.5');

        assert.deepEqual(draftFromRecord(null), {
            enabled: false,
            agentId: null,
            userRequestsPerHour: '',
            projectRequestsPerHour: '',
            userBudgetUsd: '',
            projectBudgetUsd: ''
        });

        assert.deepEqual(draftFromRecord({
            enabled: true,
            agentId: 'agent-1',
            userRequestsPerHour: 0,
            projectRequestsPerHour: 100,
            userBudgetUsd: 5.5,
            projectBudgetUsd: null
        }), {
            enabled: true,
            agentId: 'agent-1',
            userRequestsPerHour: '0',
            projectRequestsPerHour: '100',
            userBudgetUsd: '5.5',
            projectBudgetUsd: ''
        });
    });

    test('parseLimit validates integer rate limits and decimal budget limits', function (assert) {
        assert.deepEqual(parseLimit('userRequestsPerHour', ''), { valid: true, value: null });
        assert.deepEqual(parseLimit('userRequestsPerHour', '  '), { valid: true, value: null });
        assert.deepEqual(parseLimit('userRequestsPerHour', '0'), { valid: true, value: 0 });
        assert.deepEqual(parseLimit('projectRequestsPerHour', '45'), { valid: true, value: 45 });
        assert.deepEqual(parseLimit('userRequestsPerHour', '12.5'), { valid: false, reason: 'notWholeNumber' });
        assert.deepEqual(parseLimit('userRequestsPerHour', '-5'), { valid: false, reason: 'notWholeNumber' });
        assert.deepEqual(parseLimit('projectRequestsPerHour', 'abc'), { valid: false, reason: 'notWholeNumber' });

        assert.deepEqual(parseLimit('userBudgetUsd', ''), { valid: true, value: null });
        assert.deepEqual(parseLimit('userBudgetUsd', '0'), { valid: true, value: 0 });
        assert.deepEqual(parseLimit('userBudgetUsd', '12.75'), { valid: true, value: 12.75 });
        assert.deepEqual(parseLimit('projectBudgetUsd', '250'), { valid: true, value: 250 });
        assert.deepEqual(parseLimit('userBudgetUsd', '-1.5'), { valid: false, reason: 'notNumber' });
        assert.deepEqual(parseLimit('projectBudgetUsd', 'many'), { valid: false, reason: 'notNumber' });
    });

    test('validateField and validateDraft require an agent only when enabled is true', function (assert) {
        let offWithoutAgent = draftFromRecord(null);
        assert.strictEqual(validateField('agentId', offWithoutAgent), null);
        assert.true(validateDraft(offWithoutAgent).valid);

        let onWithoutAgent = { ...offWithoutAgent, enabled: true };
        assert.strictEqual(validateField('agentId', onWithoutAgent), 'agentRequired');
        let result = validateDraft(onWithoutAgent);
        assert.false(result.valid);
        assert.strictEqual(result.errors.agentId, 'agentRequired');

        let onWithInvalidLimit = {
            ...onWithoutAgent,
            agentId: 'agent-1',
            userRequestsPerHour: 'oops',
            projectBudgetUsd: '-2'
        };
        let limitResult = validateDraft(onWithInvalidLimit);
        assert.false(limitResult.valid);
        assert.strictEqual(limitResult.errors.userRequestsPerHour, 'notWholeNumber');
        assert.strictEqual(limitResult.errors.projectBudgetUsd, 'notNumber');
        assert.strictEqual(limitResult.errors.agentId, undefined);
    });

    test('isDraftDirty and diffRecordChanges send only changed fields', function (assert) {
        let existing = {
            enabled: true,
            agentId: 'stale-agent',
            userRequestsPerHour: 20,
            projectRequestsPerHour: null,
            userBudgetUsd: 10,
            projectBudgetUsd: null
        };

        let sameDraft = draftFromRecord(existing);
        assert.false(isDraftDirty(existing, sameDraft));
        assert.deepEqual(diffRecordChanges(existing, validateDraft(sameDraft).values), {});

        // Turning AI off keeps the stale agent untouched in PATCH
        let turnedOff = { ...sameDraft, enabled: false };
        assert.true(isDraftDirty(existing, turnedOff));
        assert.deepEqual(diffRecordChanges(existing, validateDraft(turnedOff).values), {
            enabled: false
        });

        // Clearing a limit sends null for that field only
        let clearedLimit = { ...sameDraft, userRequestsPerHour: '' };
        assert.true(isDraftDirty(existing, clearedLimit));
        assert.deepEqual(diffRecordChanges(existing, validateDraft(clearedLimit).values), {
            userRequestsPerHour: null
        });
    });

    test('mapProjectaiRefusal routes Gaia agent and limit refusals to their fields and keeps others general', function (assert) {
        let agentNotLive = mapProjectaiRefusal(
            { errors: [{ title: 'Unprocessable Entity', detail: 'The acting agent is not live.' }] },
            'Fallback'
        );
        assert.strictEqual(agentNotLive.fields.agentId, 'The acting agent is not live.');
        assert.deepEqual(agentNotLive.general, []);

        let notDelegable = mapProjectaiRefusal(
            { errors: [{ detail: 'The acting agent is not delegable (no delegation scopes).' }] },
            'Fallback'
        );
        assert.strictEqual(notDelegable.fields.agentId, 'The acting agent is not delegable (no delegation scopes).');

        let wrongWorkspace = mapProjectaiRefusal(
            { errors: [{ detail: "The acting agent does not belong to the project's workspace." }] },
            'Fallback'
        );
        assert.strictEqual(wrongWorkspace.fields.agentId, "The acting agent does not belong to the project's workspace.");

        let multiLimits = mapProjectaiRefusal(
            {
                errors: [
                    { detail: 'userRequestsPerHour must be a non-negative integer.' },
                    { detail: 'projectBudgetUsd must be a non-negative number.' }
                ]
            },
            'Fallback'
        );
        assert.strictEqual(multiLimits.fields.userRequestsPerHour, 'userRequestsPerHour must be a non-negative integer.');
        assert.strictEqual(multiLimits.fields.projectBudgetUsd, 'projectBudgetUsd must be a non-negative number.');
        assert.deepEqual(multiLimits.general, []);

        let conflict = mapProjectaiRefusal(
            { errors: [{ status: '409', title: 'Conflict', detail: 'AI settings already exist for this project.' }] },
            'Fallback'
        );
        assert.deepEqual(conflict.fields, {});
        assert.deepEqual(conflict.general, ['AI settings already exist for this project.']);

        let forbidden = mapProjectaiRefusal({ errors: 'Access denied to projectai' }, 'Fallback');
        assert.deepEqual(forbidden.fields, {});
        assert.deepEqual(forbidden.general, ['Access denied to projectai']);

        let generic = mapProjectaiRefusal({ errors: [{ detail: 'Adapter operation failed' }] }, 'Fallback');
        assert.deepEqual(generic.general, ['Fallback']);
    });

    test('buildAgentOptions lists workspace agents and preserves a stale saved agent', function (assert) {
        let agents = [
            { id: '1', name: 'Clio', sponsor: { name: 'Hammad' } },
            { id: '2', name: 'Hera', sponsor: null }
        ];

        let normal = buildAgentOptions(agents, null, '1', 'Saved agent (unavailable)');
        assert.strictEqual(normal.length, 2);
        assert.strictEqual(normal[0].value, '1');
        assert.strictEqual(normal[0].sponsorName, 'Hammad');

        let withStaleNamed = buildAgentOptions(agents, { id: '99', name: 'Retired Clio' }, '99', 'Saved agent (unavailable)');
        assert.strictEqual(withStaleNamed.length, 3);
        assert.strictEqual(withStaleNamed[0].value, '99');
        assert.strictEqual(withStaleNamed[0].label, 'Retired Clio');
        assert.true(withStaleNamed[0].isStale);

        let withStaleUnknown = buildAgentOptions(agents, null, '99', 'Saved agent (unavailable)');
        assert.strictEqual(withStaleUnknown[0].label, 'Saved agent (unavailable)');
        assert.true(withStaleUnknown[0].isStale);
    });
});
