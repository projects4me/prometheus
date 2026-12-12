/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import AppComponent from '../../app';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import { service } from '@ember/service';
import { htmlSafe } from '@ember/template';
import DateUtils from 'prometheus/utils/date';
import * as dates from 'prometheus/utils/date';
import { pushRecords } from 'prometheus/utils/array/record-list';
import { loadCollapsedLanes, saveCollapsedLanes, loadCollapsedRows, saveCollapsedRows } from 'prometheus/utils/board/collapsed-lanes';
import { ROW_FIELDS, buildRows, rowDefaults } from 'prometheus/utils/board/rows';

const TIME_LEFT_WARNING_THRESHOLD_HOURS = 8;
const TIME_LEFT_HIDDEN_STATUSES = ['done', 'deferred', 'wont_fix'];

/**
 * This component is used to render milestones of selected project.
 *
 * @class TaskBoardMilestones
 * @namespace Prometheus.Components
 * @extends Ember.Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class TaskBoardMilestonesComponent extends AppComponent {
	/**
	 * Places the Rows picker: in the lanes bar on phones, in the totals line above
	 *
	 * @property viewport
	 * @type Ember.Service
	 * @private
	 */
	@service viewport;

	/**
	 * The issue whose Move modal is open, or null
	 *
	 * @property movingIssue
	 * @type Object
	 * @private
	 */
	@tracked movingIssue = null;

	/**
	 * Click on a card's subject (or its parent reference): opens the quick view; Ctrl/Cmd-click opens the issue page
	 *
	 * @method openCard
	 * @param {Object} issue
	 * @param {MouseEvent} event
	 * @public
	 */
	@action openCard(issue, event) {
		if (event?.ctrlKey || event?.metaKey) {
			this.args.openIssue?.(issue);
			return;
		}
		this.args.selectIssue?.(issue);
	}

	/**
	 * Opens the Move modal for an issue
	 *
	 * @method openMoveIssue
	 * @param {Object} issue
	 * @public
	 */
	@action openMoveIssue(issue) {
		this.movingIssue = issue;
	}

	/**
	 * Closes the Move modal
	 *
	 * @method closeMoveIssue
	 * @public
	 */
	@action closeMoveIssue() {
		this.movingIssue = null;
	}

	/**
	 * Hands the Move modal's changes to the board; the modal stays open when the save fails
	 *
	 * @method saveMoveIssue
	 * @param {Object} changes Only the changed fields
	 * @returns {Promise<Boolean>}
	 * @public
	 */
	@action async saveMoveIssue(changes) {
		let saved = await this.args.moveIssue(this.movingIssue, changes);
		if (saved && !this.isDestroying && !this.isDestroyed) {
			this.movingIssue = null;
		}
		return saved;
	}

	/**
	 * This property returns the progress of the milestone
	 *
	 * @property milestoneProgress
	 * @type Number
	 * @for TaskBoardMilestones
	 * @public
	 */
	get milestoneProgress() {
		return this.calculateMilestoneProgress();
	}

	/**
	 * This property returns list of milestones
	 *
	 * @property milestone
	 * @type Object
	 * @for TaskBoardMilestones
	 * @public
	 */
	get milestone() {
		return this.args.milestone;
	}

	/**
	 * This property returns the count of completed issues
	 *
	 * @property completedIssuesCount
	 * @type Number
	 * @for TaskBoardMilestones
	 * @public
	 */
	get completedIssuesCount() {
		return this.getCompletedIssuesCount();
	}

	/**
	 * This function calculates and sets the progress of the milestone based on issue statuses.
	 *
	 * @method constructor
	 * @for TaskBoardMilestones
	 * @public
	 */
	constructor() {
		super(...arguments);
		this.collapsedLanes = this.loadCollapsedLanes();
	}

	/**
	 * Names of the status lanes the user collapsed, remembered per project
	 *
	 * @property collapsedLanes
	 * @type Array
	 * @protected
	 */
	@tracked collapsedLanes = [];

	/**
	 * Name of the lane in view on phones, highlighted in the status bar
	 *
	 * @property activeLane
	 * @type String
	 * @protected
	 */
	@tracked activeLane = null;

	/**
	 * Marks the lane the board scrolled to
	 *
	 * @method setActiveLane
	 * @param {String} statusName
	 * @public
	 */
	@action setActiveLane(statusName) {
		if (this.isDestroying || this.isDestroyed) return;
		this.activeLane = statusName;
	}

	/**
	 * Scrolls the lane of the status into view (status bar chip tap)
	 *
	 * @method scrollToLane
	 * @param {String} statusName
	 * @param {Event} event
	 * @public
	 */
	@action scrollToLane(statusName, event) {
		const board = event.currentTarget.closest('.task-board__milestone').querySelector('.task-board__lanes');
		const lane = Array.from(board.children).find((el) => el.getAttribute('data-lane-name') === statusName);
		if (!lane) return;
		this.activeLane = statusName;
		const left = board.scrollLeft + lane.getBoundingClientRect().left - board.getBoundingClientRect().left;
		board.scrollTo({ left, behavior: 'smooth' });
	}

	/**
	 * The field the issues are grouped into rows by (@rowsBy): none, assignee, type or priority
	 *
	 * @property rowsBy
	 * @type String
	 * @public
	 */
	get rowsBy() {
		return ROW_FIELDS.includes(this.args.rowsBy) ? this.args.rowsBy : 'none';
	}

	/**
	 * Whether the board shows rows with headers; without them the board is one set of lanes
	 *
	 * @property hasRows
	 * @type Boolean
	 * @public
	 */
	get hasRows() {
		return this.rowsBy !== 'none';
	}

	/**
	 * The rows of the milestone's issues, each with one cell per status
	 *
	 * @property rows
	 * @type Array<Object>
	 * @public
	 */
	get rows() {
		return buildRows(this.rowsBy, this.sortedIssues, { members: this.args.members, issueTypes: this.args.issueTypes });
	}

	/**
	 * The lanes' grid columns (one per status) when the board shows rows
	 *
	 * @property lanesStyle
	 * @type SafeString
	 * @public
	 */
	get lanesStyle() {
		if (!this.hasRows) return undefined;
		return htmlSafe(`--task-board-columns: ${this.args.statuses?.length ?? 0};`);
	}

	/**
	 * The collapsed rows per project and field (`<projectId>:<field>`), once changed
	 *
	 * @property collapsedRowsByField
	 * @type Object
	 * @private
	 */
	@tracked collapsedRowsByField = {};

	/**
	 * Keys of the rows the user collapsed for the current field, remembered per project and field
	 *
	 * @property collapsedRows
	 * @type Array<String>
	 * @public
	 */
	get collapsedRows() {
		if (!this.hasRows) return [];
		const projectId = this.trackedProject.getProjectId();
		return this.collapsedRowsByField[`${projectId}:${this.rowsBy}`] ?? loadCollapsedRows(projectId, this.rowsBy);
	}

	/**
	 * Collapses the row, or expands it when collapsed, and remembers the choice
	 *
	 * @method toggleRow
	 * @param {String} key
	 * @public
	 */
	@action toggleRow(key) {
		const projectId = this.trackedProject.getProjectId();
		const keys = this.collapsedRows.includes(key) ? this.collapsedRows.filter((name) => name !== key) : [...this.collapsedRows, key];
		this.collapsedRowsByField = { ...this.collapsedRowsByField, [`${projectId}:${this.rowsBy}`]: keys };
		saveCollapsedRows(projectId, this.rowsBy, keys);
	}

	/**
	 * The number of issues with the status among the issues (one row's cell)
	 *
	 * @method countIssuesWithStatus
	 * @param {Array} issues
	 * @param {String} statusName
	 * @return {Number}
	 * @public
	 */
	@action countIssuesWithStatus(issues, statusName) {
		return (issues ?? []).filter((issue) => issue.status === statusName).length;
	}

	loadCollapsedLanes() {
		return loadCollapsedLanes(this.trackedProject.getProjectId());
	}

	/**
	 * Collapses the lane of the status, or expands it when collapsed, and remembers the choice
	 *
	 * @method toggleLane
	 * @param {String} statusName
	 * @public
	 */
	@action toggleLane(statusName) {
		const names = this.collapsedLanes.includes(statusName)
			? this.collapsedLanes.filter((name) => name !== statusName)
			: [...this.collapsedLanes, statusName];
		this.collapsedLanes = names;
		saveCollapsedLanes(this.trackedProject.getProjectId(), names);
		this.args.onLanesChange?.();
	}

	/**
	 * This function calculates the progress of the milestone based on completed issues.
	 * Issues with status 'done', 'complete', 'closed', or 'deferred' are considered completed.
	 *
	 * @method calculateMilestoneProgress
	 * @public
	 */
	calculateMilestoneProgress() {
		if (!this.milestone) return 0;
		return this.args.getMilestoneProgress(this.milestone);
	}

	/**
	 * This function returns the count of completed issues.
	 * Issues with status 'done', 'complete', 'closed', or 'deferred' are considered completed.
	 *
	 * @method getCompletedIssuesCount
	 * @public
	 */
	getCompletedIssuesCount() {
		if (!this.milestone) return 0;
		return this.args.getCompletedIssuesCount(this.milestone);
	}

	/**
	 * This function returns the count of issues for a specific status.
	 *
	 * @method getIssuesCountForStatus
	 * @param {String} statusName - The name of the status
	 * @public
	 */
	@action getIssuesCountForStatus(statusName) {
		let milestone = this.milestone;
		return milestone.issues.filter((item) => item.status === statusName).length;
	}

	/**
	 * This function returns the spent time of the milestone in hours and minutes.
	 *
	 * @property spent
	 * @type Object
	 * @for TaskBoardMilestones
	 * @public
	 */
	get spent() {
		return this.calculateTimeForContext('spent');
	}

	/**
	 * This function returns the estimated time of the milestone in hours and minutes.
	 *
	 * @property estimated
	 * @type Object
	 * @for TaskBoardMilestones
	 * @public
	 */
	get estimated() {
		return this.calculateTimeForContext('estimated');
	}

	/**
	 * Calculates the total time (hours and minutes) for a given context (spent or estimated).
	 * Normalizes minutes to ensure they don't exceed 60.
	 *
	 * @method calculateTimeForContext
	 * @param {String} context - The context ('spent' or 'estimated')
	 * @returns {Object} - { hours: number, minutes: number }
	 * @for TaskBoardMilestones
	 * @public
	 */
	calculateTimeForContext(context) {
		let timelogs = [];

		this.milestone.issues.forEach((issue) => {
			issue[context]?.forEach((timelog) => {
				timelogs.push(timelog);
			});
		});

		return this.getNormalizedTimeFromTimelogs(timelogs);
	}

	/**
	 * The presets of the Add Issue dialog: the status of the lane it was opened from and this milestone
	 *
	 * @property issueDefaults
	 * @type Object
	 * @protected
	 */
	@tracked issueDefaults = null;

	/**
	 * This flag is used to show or hide the Add Issue dialog
	 *
	 * @property addIssueDialog
	 * @type boolean
	 * @protected
	 */
	@tracked addIssueDialog = false;

	/**
	 * This function is used to show the add issue modal dialog box
	 *
	 * @method showAddIssueDialog
	 * @param {String} statusName The lane the dialog was opened from
	 * @param {Object} [row] The row of the cell it was opened from: its value is preset too
	 * @public
	 */
	@action showAddIssueDialog(statusName, row) {
		let status = this.args.statuses.find((status) => status.name === statusName);
		this.issueDefaults = {
			statusId: status.id,
			status: status.name,
			milestoneId: this.args.milestone.id,
			...(this.hasRows ? rowDefaults(row) : {})
		};
		this.addIssueDialog = true;
	}

	/**
	 * This function is used to hide the add issue modal dialog box
	 *
	 * @method removeAddIssueModal
	 * @public
	 */
	@action removeAddIssueModal() {
		if (this.isDestroyed || this.isDestroying) return;
		this.addIssueDialog = false;
	}

	/**
	 * Adds the issue the dialog created to the milestone
	 *
	 * @method issueCreated
	 * @param {Object} issue
	 * @public
	 */
	@action issueCreated(issue) {
		pushRecords(this.milestone.issues, [issue]);
	}

	/**
	 * This property returns the sorted issues
	 *
	 * @property sortedIssues
	 * @type Array
	 * @for TaskBoardMilestones
	 */
	get sortedIssues() {
		let issues = (this.milestone.issues || []).slice().sort((a, b) => {
			return new Date(b.dateModified) - new Date(a.dateModified);
		});
		return issues;
	}

	/**
	 * Returns total time for issue context.
	 *
	 * @method getIssueTime
	 * @param {Object} issue
	 * @param {String} context
	 * @returns {Object}
	 * @public
	 */
	getIssueTime(issue, context) {
		let timelogs = issue?.[context] || [];

		return this.getNormalizedTimeFromTimelogs(timelogs);
	}

	/**
	 * Aggregates timelogs and normalizes total minutes.
	 *
	 * @method getNormalizedTimeFromTimelogs
	 * @param {Array} timelogs
	 * @returns {Object}
	 * @public
	 */
	getNormalizedTimeFromTimelogs(timelogs = []) {
		let totalHours = 0;
		let totalMinutes = 0;

		timelogs.forEach((timelog) => {
			let daysToHours = (parseInt(timelog?.days, 10) || 0) * 8;
			let hours = (parseInt(timelog?.hours, 10) || 0) + daysToHours;
			let minutes = parseInt(timelog?.minutes, 10) || 0;

			totalHours += hours;
			totalMinutes += minutes;
		});

		let normalized = DateUtils.normalizeMinutes(totalMinutes);
		totalHours += normalized.hours;
		totalMinutes = normalized.minutes;

		return {
			hours: totalHours,
			minutes: totalMinutes
		};
	}

	/**
	 * Returns compact display label for issue timelogs.
	 *
	 * @method getIssueTimeLabel
	 * @param {Object} issue
	 * @param {String} context
	 * @returns {String}
	 * @public
	 */
	@action getIssueTimeLabel(issue, context) {
		let issueTime = this.getIssueTime(issue, context);
		let hoursLabel = this.intl.t('views.app.board.hours');
		let minutesLabel = this.intl.t('views.app.board.minutes');

		if (!issueTime.hours && !issueTime.minutes) {
			return `0${hoursLabel}`;
		}

		if (!issueTime.minutes) {
			return `${issueTime.hours}${hoursLabel}`;
		}

		return `${issueTime.hours}${hoursLabel} ${issueTime.minutes}${minutesLabel}`;
	}

	/**
	 * The open blockers of an issue card, from the lookup the board loaded.
	 *
	 * @method getBlockers
	 * @param {Object} issue
	 * @returns {Array}
	 * @public
	 */
	@action getBlockers(issue) {
		return this.args.blockers?.for(issue.id) ?? [];
	}

	/**
	 * Returns time-left display metadata for issue card.
	 *
	 * @method getIssueTimeLeftMeta
	 * @param {Object} issue
	 * @returns {Object}
	 * @public
	 */
	@action getIssueTimeLeftMeta(issue) {
		if (TIME_LEFT_HIDDEN_STATUSES.includes(issue?.status)) {
			return { label: '', state: 'normal', hoursLeft: null, isVisible: false };
		}

		if (!issue?.startDate || !issue?.endDate) {
			return {
				label: this.intl.t('views.app.board.notAvailable'),
				state: 'normal',
				hoursLeft: null,
				isVisible: true
			};
		}

		let now = dates.now();
		let startDate = issue.startDate;
		let endDate = issue.endDate;

		if (!dates.isValid(startDate) || !dates.isValid(endDate) || dates.isBefore(endDate, startDate)) {
			return {
				label: this.intl.t('views.app.board.notAvailable'),
				state: 'normal',
				hoursLeft: null,
				isVisible: true
			};
		}

		let hoursLeft = 0;
		if (dates.isBefore(now, startDate)) {
			hoursLeft = dates.diff(endDate, startDate, 'hours');
		} else {
			hoursLeft = dates.diff(endDate, now, 'hours');
		}

		if (hoursLeft <= 0) {
			return {
				label: this.intl.t('views.app.board.overdue'),
				state: 'overdue',
				hoursLeft,
				isVisible: true
			};
		}

		if (hoursLeft <= TIME_LEFT_WARNING_THRESHOLD_HOURS) {
			return {
				label: this.intl.t('views.app.board.timeLeft', {
					hoursLeft,
					hours: this.intl.t('views.app.board.hours')
				}),
				state: 'warning',
				hoursLeft,
				isVisible: true
			};
		}

		return {
			label: this.intl.t('views.app.board.timeLeft', {
				hoursLeft,
				hours: this.intl.t('views.app.board.hours')
			}),
			state: 'normal',
			hoursLeft,
			isVisible: true
		};
	}

	/**
	 * Returns issue type color styles for tag.
	 *
	 * @method getIssueTypeTagStyle
	 * @param {Object} issue
	 * @returns {String}
	 * @public
	 */
	@action getIssueTypeTagStyle(issue) {
		let issueTypeName = issue.issuetype.get('name');
		let colorHash = new ColorHash();
		let color = colorHash.rgb(issueTypeName);

		return htmlSafe(`border-color: rgba(${color[0]}, ${color[1]}, ${color[2]}, 1); background-color: rgba(${color[0]}, ${color[1]}, ${color[2]}, 0.16); color: rgba(${color[0]}, ${color[1]}, ${color[2]}, 1);`);
	}
}
