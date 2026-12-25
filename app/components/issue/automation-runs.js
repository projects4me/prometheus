/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { isOpenStatus } from 'prometheus/utils/workflow/run-timeline';
import { parseGaia, now, diff, humanizeDuration, format } from 'prometheus/utils/date';

/** Runs per page: the box loads five and "Show more" the next five. */
const PAGE_SIZE = 5;

/**
 * The Automation runs box of the issue detail page: the latest workflow runs the issue triggered, newest started
 * first, each with its status, workflow, start and duration, linking to the workflow. Reloads its first page when
 * `@refreshKey` changes (a run on the issue finished, or Hermes reconnected).
 *
 * @class IssueAutomationRunsComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <Issue::AutomationRuns @issue={{this.issue}} @refreshKey={{this.runsVersion}} />
 */
export default class IssueAutomationRunsComponent extends Component {
	@service workflowRuns;
	@service intl;

	@tracked rows = [];
	@tracked isLoading = true;
	@tracked loadFailed = false;
	@tracked hasMore = false;
	@tracked isLoadingMore = false;
	@tracked moreFailed = false;

	/** Newest read wins: a slower, older read is dropped. */
	requestId = 0;
	page = 1;
	loadedIssueId = null;

	/**
	 * The count in the header: the runs shown, with a plus while more follow
	 *
	 * @property count
	 * @type String
	 */
	get count() {
		return `${this.rows.length}${this.hasMore ? '+' : ''}`;
	}

	/**
	 * Whether the issue has no runs
	 *
	 * @property isEmpty
	 * @type Boolean
	 */
	get isEmpty() {
		return this.rows.length === 0;
	}

	/**
	 * Loads (or reloads) the first page. A reload after a live event keeps the rows on screen until the new ones arrive.
	 *
	 * @method load
	 */
	@action
	async load() {
		let issueId = this.args.issue?.id;
		if (!issueId) {
			return;
		}
		let first = this.loadedIssueId !== issueId;
		this.loadedIssueId = issueId;
		let request = ++this.requestId;
		if (first) {
			this.rows = [];
			this.hasMore = false;
			this.page = 1;
		}
		if (first || this.rows.length === 0) {
			this.isLoading = true;
		}
		this.loadFailed = false;
		this.moreFailed = false;
		try {
			let result = await this.workflowRuns.loadRecordRuns('Issue', issueId, 1, this.page * PAGE_SIZE);
			if (this.superseded(request)) {
				return;
			}
			this.rows = this.build(result);
			this.hasMore = result.hasMore;
		} catch (error) {
			if (this.superseded(request)) {
				return;
			}
			this.loadFailed = true;
			this.rows = [];
			console.warn('Issue::AutomationRuns: the runs could not be loaded', error);
		} finally {
			if (!this.superseded(request)) {
				this.isLoading = false;
			}
		}
	}

	/**
	 * Loads the next page and appends it
	 *
	 * @method showMore
	 */
	@action
	async showMore() {
		if (this.isLoadingMore) {
			return;
		}
		let request = this.requestId;
		this.isLoadingMore = true;
		this.moreFailed = false;
		try {
			let result = await this.workflowRuns.loadRecordRuns('Issue', this.args.issue.id, this.page + 1, PAGE_SIZE);
			if (this.superseded(request)) {
				return;
			}
			this.page++;
			let known = new Set(this.rows.map(row => row.id));
			this.rows = [...this.rows, ...this.build(result).filter(row => !known.has(row.id))];
			this.hasMore = result.hasMore;
		} catch {
			if (!this.superseded(request)) {
				this.moreFailed = true;
			}
		} finally {
			if (!isDestroying(this) && !isDestroyed(this)) {
				this.isLoadingMore = false;
			}
		}
	}

	/**
	 * Whether the component was torn down or a newer read started since the request
	 *
	 * @method superseded
	 * @param {Number} request
	 * @return {Boolean}
	 * @private
	 */
	superseded(request) {
		return isDestroying(this) || isDestroyed(this) || request !== this.requestId;
	}

	/**
	 * The rows of a page: status, workflow, start and duration
	 *
	 * @method build
	 * @param {Object} result As returned by WorkflowRunsService.loadRecordRuns
	 * @return {Array}
	 * @private
	 */
	build({ runs, workflows }) {
		return runs.map(run => {
			let started = run.startedAt || run.dateCreated;
			return {
				id: run.id,
				status: run.status,
				workflowId: run.workflowId,
				workflowName: workflows[run.workflowId]?.name || this.intl.t('views.app.issue.detail.automationRuns.unknownWorkflow'),
				started,
				startedExact: started ? format(parseGaia(started), 'YYYY-MM-DD HH:mm') : '',
				duration: this.duration(run, started)
			};
		});
	}

	/**
	 * "Running for 2m" while the run is active, its length once it finished
	 *
	 * @method duration
	 * @param {Object} run
	 * @param {String} started
	 * @return {String}
	 * @private
	 */
	duration(run, started) {
		if (!started) {
			return '';
		}
		let open = isOpenStatus(run.status);
		if (!open && !run.finishedAt) {
			return '';
		}
		let milliseconds = Math.max(0, diff(open ? now() : parseGaia(run.finishedAt), parseGaia(started), 'milliseconds'));
		let text = humanizeDuration(milliseconds);
		return open ? this.intl.t('views.app.issue.detail.automationRuns.runningFor', { duration: text }) : text;
	}
}
