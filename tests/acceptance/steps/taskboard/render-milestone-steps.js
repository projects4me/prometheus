import steps from '../steps';
import { click } from '@ember/test-helpers';
let recorded = [];

export default function (assert) {
	return steps(assert)
	.given('Each issue has $hours hours and $minutes minutes of $context time', function (hours, minutes, context) {
		let issues = server.schema.issues.all()
		let timelog = server.schema.create('timelog', {	
			days: 0,
			hours: hours,
			minutes: minutes,
		})
		issues.models.forEach(issue => {
			issue.update({
				[context]: [timelog]
			});
		});
	})
	.when('User clicks on first issue quick view', async function () {
		let issue = server.schema.issues.all().models[0];
		let issueEl = document.querySelector(`[data-field-issue-id="${issue.id}"] [data-issue-subject]`);
		await click(issueEl);
	})
	.then('User should see $hours hours and $minutes minutes of $context time of first milestone', function (hours, minutes, context) {
		let milestone = server.schema.milestones.all().models[0];
		let milestoneEl = document.querySelector(`[data-milestone-details="${milestone.id}"]`);
		let timelogEl = milestoneEl.querySelector(`[data-milestone-time="${context}"]`);
		let contextText = context === 'spent' ? 'Spent' : 'Estimated';
		assert.equal(timelogEl.innerText, `${contextText} ${hours} h ${minutes} m`);

	})
	.then('User should see issue details section with issue subject', function () {
		let issue = server.schema.issues.all().models[0];
		let panel = document.querySelector('[data-test-issue-quick-view-panel]');
		assert.ok(panel, 'the quick view is open');
		assert.true(panel.textContent.includes(issue.subject));
	})
	.given('API requests are recorded', function () {
		recorded = [];
		server.pretender.handledRequest = (verb, path) => {
			recorded.push({ verb, path });
		};
	})
	.then('The board should have loaded through $count bulk requests and no per-milestone issue requests', function (count) {
		let bulk = recorded.filter((request) => request.verb === 'POST' && /\/bulk$/.test(request.path.split('?')[0]));
		let issueGets = recorded.filter((request) => request.verb === 'GET' && /\/issue$/.test(request.path.split('?')[0]) && decodeURIComponent(request.path).includes('Issue.milestoneId'));
		assert.equal(bulk.length, parseInt(count), `${count} bulk requests`);
		assert.equal(issueGets.length, 0, 'no separate issue requests');
	})
	.then(
		'User should see $issuesCount issues in $status status',
		function (issuesCount, status) {
			let statusLane = document.querySelector(
				`[data-field-status="${status}"]`
			);
			let match = statusLane.innerText.match(/(\d+)\s*$/);
			assert.equal(
				match[1],
				issuesCount,
				`User should see ${issuesCount} issues in ${status}`
			);
		}
	);
}
