import { module, test } from 'qunit';
import { parse } from 'prometheus/utils/query/parse';
import { serialize } from 'prometheus/utils/query/serializer';
import { issueQuerySchema } from 'prometheus/tests/helpers/query-schema';
import { blocksLinks, blocksLinksQuery, dayIssuesQuery, issueRangeQuery, milestoneRangeQuery, workspaceProjectByCodeQuery, workspaceProjectsQuery } from 'prometheus/utils/calendar/queries';

const RANGE = { first: '2026-10-26', last: '2026-12-06' };

module('Unit | Utility | calendar/queries', function () {
	test('workspace projects: one page of the other projects of the workspace, by name', function (assert) {
		assert.deepEqual(workspaceProjectsQuery('3', '5', 2), {
			query: '((Project.workspaceId : 3) AND (Project.id !: 5))',
			fields: 'Project.id,Project.name,Project.shortCode,Project.workspaceId',
			sort: 'Project.name',
			order: 'asc',
			page: 2
		});
		assert.strictEqual(workspaceProjectsQuery('3', '5').page, 1);
	});

	test('workspace project by code: one project of the workspace', function (assert) {
		assert.deepEqual(workspaceProjectByCodeQuery('3', 'AGAIA'), {
			query: '((Project.workspaceId : 3) AND (Project.shortCode : AGAIA))',
			fields: 'Project.id,Project.name,Project.shortCode,Project.workspaceId',
			limit: 1
		});
	});

	test('workspace project queries: a value that would change the query throws', function (assert) {
		assert.throws(() => workspaceProjectByCodeQuery('3', 'A) OR (Project.id : 1'));
		assert.throws(() => workspaceProjectsQuery('3) OR (x', '5'));
		assert.throws(() => workspaceProjectsQuery('3', undefined));
	});

	test('issues: the project, overlapping the range or due in it with no start date, hasOne rels only', function (assert) {
		assert.deepEqual(issueRangeQuery('5', RANGE), {
			query:
				'((Issue.projectId : 5) AND (((Issue.endDate >: 2026-10-26) AND (Issue.startDate <: 2026-12-06)) OR ' +
				'((Issue.startDate NULL) AND (Issue.endDate >: 2026-10-26) AND (Issue.endDate <: 2026-12-06))))',
			rels: 'assignedTo,issuemilestone',
			sort: 'Issue.endDate',
			order: 'ASC',
			limit: -1
		});
	});

	test('issues: the active search is ANDed in', function (assert) {
		let { query } = issueRangeQuery('5', RANGE, ' (Issue.status : done) ');
		assert.true(query.startsWith('(((Issue.projectId : 5) AND'));
		assert.true(query.endsWith(') AND ((Issue.status : done))'));
		assert.notOk(/Issue\.id/.test(query), 'never a list of ids');
	});

	test('issues: a search that closes the scope group early is ignored', function (assert) {
		let base = issueRangeQuery('5', RANGE).query;
		assert.strictEqual(issueRangeQuery('5', RANGE, 'x) OR (Issue.projectId : 9').query, base);
		assert.strictEqual(issueRangeQuery('5', RANGE, '(Issue.status : done').query, base);
	});

	test('milestones: the project, due in the range', function (assert) {
		assert.deepEqual(milestoneRangeQuery('5', RANGE), {
			query: '((Milestone.projectId : 5) AND (Milestone.endDate >: 2026-10-26) AND (Milestone.endDate <: 2026-12-06))',
			sort: 'Milestone.endDate',
			order: 'ASC',
			limit: -1
		});
	});

	test('blocks links: of the project as source or target, filtered by type on the server, no rels', function (assert) {
		assert.deepEqual(blocksLinksQuery('5'), {
			query: '((Issuelink.type : blocks) AND ((Issuelink.projectId : 5) OR (Issuelink.targetProjectId : 5)))',
			limit: -1
		});
	});

	test('blocks links: maps the blocks links to source and target issue ids, skipping other types and missing ids', function (assert) {
		let links = [
			{ type: 'blocks', sourceIssueId: 1, targetIssueId: '2' },
			{ type: 'relates', sourceIssueId: '3', targetIssueId: '4' },
			{ type: 'blocks', sourceIssueId: null, targetIssueId: '5' },
			null
		];
		assert.deepEqual(blocksLinks(links), [{ sourceId: '1', targetId: '2' }]);
		assert.deepEqual(blocksLinks(null), []);
	});

	test('day issues: cover the day, or are due on it with no start date', function (assert) {
		assert.strictEqual(
			dayIssuesQuery('2026-12-02'),
			'(((Issue.startDate <: 2026-12-02) AND (Issue.endDate >: 2026-12-02)) OR ((Issue.startDate NULL) AND (Issue.endDate >: 2026-12-02) AND (Issue.endDate <: 2026-12-02)))'
		);
	});

	test('day issues: ANDs the active search, ignoring one that is unbalanced', function (assert) {
		let base = dayIssuesQuery('2026-12-02');
		assert.strictEqual(dayIssuesQuery('2026-12-02', ' (Issue.status : done) '), `(${base}) AND ((Issue.status : done))`);
		assert.strictEqual(dayIssuesQuery('2026-12-02', '(Issue.status : done'), base);
		assert.strictEqual(dayIssuesQuery('2026-12-02', null), base);
	});

	test('day issues: the issue list search reads the query without errors and writes the same filter back', function (assert) {
		let query = dayIssuesQuery('2026-12-02', '(Issue.status : done)');
		let { tree, errors } = parse(query, issueQuerySchema());
		assert.deepEqual(errors, [], JSON.stringify(errors));
		let written = serialize(tree).query;
		assert.strictEqual(serialize(parse(written, issueQuerySchema()).tree).query, written);
		assert.ok(written.includes('Issue.startDate <: 2026-12-02'));
		assert.ok(written.includes('Issue.startDate NULL'));
		assert.ok(written.includes('Issue.status : done'));
	});
});
