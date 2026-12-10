import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { buildActivityGroups } from 'prometheus/utils/conversation/room-activity';

module('Integration | Component | conversation/activity-box', function (hooks) {
    setupRenderingTest(hooks);

    const activity = (id, type, context, dateCreated = '2026-01-0' + id + ' 10:00:00') => ({
        id: String(id), type, context, createdUserName: 'Rana Nouman', dateCreated
    });

    test('it writes one sentence per kind Gaia records', async function (assert) {
        this.set('activities', {
            hasMore: false,
            records: [
                activity(1, 'created', {}),
                activity(2, 'updated', { field: 'subject' }),
                activity(3, 'updated', { field: 'description' }),
                activity(4, 'linked', { newIssueNumber: 7 }),
                activity(5, 'linked', { oldIssueNumber: 7, newIssueNumber: 9 }),
                activity(6, 'unlinked', { oldIssueNumber: 9 })
            ]
        });
        await render(hbs`<Conversation::ActivityBox @activities={{this.activities}} @roomType="discussion" />`);
        let sentences = [...this.element.querySelectorAll('[data-activity-sentence]')].map((el) => el.textContent.trim());
        assert.deepEqual(sentences, [
            'Rana Nouman started the thread',
            'Rana Nouman edited the subject',
            'Rana Nouman edited the description',
            'Rana Nouman linked issue #7',
            'Rana Nouman changed the linked issue from #7 to #9',
            'Rana Nouman cleared the linked issue #9'
        ]);
        assert.dom('[data-btn="show-more-activities"]').doesNotExist();
    });

    test('a vote says the vote was started, and Show more asks for the rest', async function (assert) {
        let loaded = 0;
        this.set('activities', { hasMore: true, records: [activity(1, 'created', {})], loadAll: () => loaded++ });
        await render(hbs`<Conversation::ActivityBox @activities={{this.activities}} @roomType="vote" />`);
        assert.dom('[data-activity-sentence]').hasText('Rana Nouman started the vote');
        await click('[data-btn="show-more-activities"]');
        assert.strictEqual(loaded, 1);
    });

    test('it shows the empty text with no activities', async function (assert) {
        this.set('activities', { hasMore: false, records: [] });
        await render(hbs`<Conversation::ActivityBox @activities={{this.activities}} @roomType="discussion" />`);
        assert.dom('[data-activity-empty]').exists();
    });

    test('activities are grouped by day, newest first, and rendered on the Timeline', async function (assert) {
        let groups = buildActivityGroups([activity(1, 'created', {}, '2026-03-04 10:00:00'), activity(2, 'created', {}, '2026-03-04 09:00:00'), activity(3, 'created', {}, '2026-03-02 10:00:00')], 'discussion');
        assert.deepEqual(Object.keys(groups), ['04 Mar 2026', '02 Mar 2026']);
        assert.strictEqual(groups['04 Mar 2026'].length, 2);
        this.set('activities', { hasMore: false, records: [activity(1, 'created', {}, '2026-03-04 10:00:00'), activity(3, 'created', {}, '2026-03-02 10:00:00')] });
        await render(hbs`<Conversation::ActivityBox @activities={{this.activities}} @roomType="discussion" />`);
        assert.dom('.app-ui-timeline__label').exists({ count: 2 });
        assert.dom('[data-activity-sentence]').exists({ count: 2 });
        assert.dom('[data-activity-sentence]').hasText(/\S/);
        assert.dom('.thread-activities').doesNotExist();
    });
});
