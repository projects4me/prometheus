import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | project/milestones', function (hooks) {
	setupRenderingTest(hooks);

	test('it renders some milestones of project', async function (assert) {
		let issues = [
            {
                subject: "Issue Test 1",
                status: "done"
            },
            {
                subject: "Issue Test 2",
                status: "complete"
            },
            {
                subject: "Issue Test 3",
                status: "closed"
            },
            {
                subject: "Issue Test 4",
                status: "done"
            }
        ]

        let milestones = [
            {
                name: "Beta",
                status: "in_progress",
                startDate: "2015-05-19",
                endDate: "2022-04-22",
                milestoneType: "version",
                issues: issues
            },
            {
                name: "v0.1",
                status: "closed",
                startDate: "2016-05-19",
                endDate: "2021-04-22",
                milestoneType: "version",
                issues: issues
            },
        ]
        let editMilestone = () => true;

        this.set('editMilestone', editMilestone);

        for (let i = 0; i < milestones.length; i++) {
            let milestone = milestones[i];
            this.set('milestone', milestone);

            await render(hbs`
                <Project::Milestones
                    @milestone={{this.milestone}}
                    @editMilestone={{this.editMilestone}}
                />
            `);
            let milestoneEl = document.querySelector(`[data-milestone='${milestone.name} | ${milestone.startDate}']`);
            assert.dom(milestoneEl).exists();
            assert.dom(milestoneEl.querySelector('[data-milestone="details"]')).hasText(`${milestone.name} - ${milestone.issues.length} Issues`);
        }
	});

	test('it renders a read-only workspace milestone from its counts', async function (assert) {
		this.set('milestone', {
			name: 'Release 1',
			status: 'in_progress',
			startDate: '2026-01-05',
			endDate: '2026-03-01',
			projectCount: 3,
			issueCount: 8,
			doneIssueCount: 2
		});

		await render(hbs`<Project::Milestones @milestone={{this.milestone}} />`);

		assert.dom('[data-milestone="details"]').hasText('Release 1 - 8 Issues');
		assert.dom('[data-milestone="details"]').doesNotHaveAttribute('href');
		assert.dom('[data-milestone="progress"]').hasText('25%');
		assert.dom('[data-milestone="issues"]').includesText('2/8');
		assert.dom('[data-milestone="projects"]').exists();
		assert.dom('[data-milestone-action="edit"]').doesNotExist();
	});

	test('it shows 0% for a workspace milestone without issues', async function (assert) {
		this.set('milestone', {
			name: 'Empty',
			status: 'planned',
			startDate: '2026-01-05',
			endDate: '2026-03-01',
			issueCount: 0,
			doneIssueCount: null
		});

		await render(hbs`<Project::Milestones @milestone={{this.milestone}} />`);

		assert.dom('[data-milestone="progress"]').hasText('0%');
		assert.dom('[data-milestone="issues"]').includesText('0/0');
		assert.dom('[data-milestone="projects"]').doesNotExist();
	});
});
