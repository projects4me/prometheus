/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The runs list of a workflow: its URL params, the status filter and the Gaia request. Pure functions, no state.
 *
 * @module Workflow.RunList
 */

export const DEFAULT_STATUS = 'all';
export const DEFAULT_PAGE = 1;
export const PAGE_SIZE = 20;

/**
 * The statuses each filter shows; All has none and shows every run
 */
export const STATUS_FILTERS = Object.freeze({
    all: [],
    active: ['queued', 'running', 'waiting', 'compensating'],
    failed: ['failed'],
    completed: ['completed'],
    cancelled: ['cancelled']
});

/**
 * The URL params of the list: the status filter, the page and the parent run the list is narrowed to
 */
export const RUN_LIST_PARAMS = Object.freeze({
    status: { default: DEFAULT_STATUS, type: 'string' },
    page: { default: DEFAULT_PAGE, type: 'number', resetOnChange: true },
    parent: { default: '', type: 'string' }
});

/**
 * The filter a URL value names; an unknown value is All
 *
 * @method statusFilter
 * @param {String} value
 * @returns {String}
 */
export function statusFilter(value) {
    return Object.hasOwn(STATUS_FILTERS, value) ? value : DEFAULT_STATUS;
}

/**
 * The run id a URL value names, empty when it is not a plain id
 *
 * @method parentRunId
 * @param {String} value
 * @returns {String}
 */
export function parentRunId(value) {
    return /^[\w-]+$/.test(String(value ?? '')) ? String(value) : '';
}

/**
 * The Gaia request for one page of a workflow's runs, newest first
 *
 * @method buildRunListRequest
 * @param {Object} values { workflowId, status, page, parent }
 * @returns {Object}
 */
export function buildRunListRequest({ workflowId, status, page, parent } = {}) {
    let conditions = [`(Workflowrun.workflowId : ${/^[\w-]+$/.test(String(workflowId ?? '')) ? workflowId : 0})`];
    let statuses = STATUS_FILTERS[statusFilter(status)];
    if (statuses.length) {
        conditions.push(`(Workflowrun.status CONTAINS ${statuses.map(name => `'${name}'`).join(',')})`);
    }
    if (parentRunId(parent)) {
        conditions.push(`(Workflowrun.parentRunId : ${parentRunId(parent)})`);
    }
    let number = Number(page);
    return {
        query: conditions.join(' AND '),
        sort: 'Workflowrun.startedAt',
        order: 'DESC',
        page: Number.isFinite(number) && number > 0 ? number : DEFAULT_PAGE
    };
}

/**
 * The query that reads the issues of the runs' records in one request, null when no run is about an issue
 *
 * @method issuesQuery
 * @param {Array} runs
 * @returns {Object|null}
 */
export function issuesQuery(runs) {
    let ids = [...new Set(runs
        .filter(run => run.entityType === 'Issue' && /^\d+$/.test(String(run.entityId ?? '')))
        .map(run => String(run.entityId)))];
    if (!ids.length) {
        return null;
    }
    return { query: ids.map(id => `(Issue.id : ${id})`).join(' OR '), limit: -1 };
}
