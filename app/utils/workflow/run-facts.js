/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { hasKind } from 'prometheus/utils/workflow/node-catalog';

const TRACEPARENT = /^[0-9a-f]{2}-([0-9a-f]{32})-[0-9a-f]{16}-[0-9a-f]{2}$/i;

/**
 * The reference a run is named by until Gaia numbers its runs: the first 8 characters of its id
 *
 * @function runReference
 * @param {String|Number} id
 * @return {String}
 */
export function runReference(id) {
    return String(id ?? '').slice(0, 8);
}

/**
 * The trace id (correlation id) of a run: the second field of its W3C traceparent
 *
 * @function traceIdOf
 * @param {String} traceparent `00-<trace id>-<span id>-<flags>`
 * @return {String|null} null when the run has none or the value doesn't parse
 */
export function traceIdOf(traceparent) {
    let match = TRACEPARENT.exec(String(traceparent ?? '').trim());
    return match ? match[1] : null;
}

/**
 * The short form of a length of time: "2m 14s", "1h 3m", "45s"
 *
 * @function formatSpan
 * @param {Number} milliseconds
 * @return {String}
 */
export function formatSpan(milliseconds) {
    let total = Math.max(0, Math.round(milliseconds / 1000));
    let hours = Math.floor(total / 3600);
    let minutes = Math.floor((total % 3600) / 60);
    let seconds = total % 60;
    if (hours) {
        return minutes ? `${hours}h ${minutes}m` : `${hours}h`;
    }
    if (minutes) {
        return seconds ? `${minutes}m ${seconds}s` : `${minutes}m`;
    }
    return `${seconds}s`;
}

/**
 * The milliseconds between two timestamps, null when the start is missing or either doesn't parse
 *
 * @function spanBetween
 * @param {String} startedAt
 * @param {String} finishedAt when empty, `now`
 * @param {Number} now
 * @return {Number|null}
 */
export function spanBetween(startedAt, finishedAt, now = Date.now()) {
    let start = Date.parse(String(startedAt ?? '').replace(' ', 'T'));
    let end = finishedAt ? Date.parse(String(finishedAt).replace(' ', 'T')) : now;
    return Number.isNaN(start) || Number.isNaN(end) ? null : end - start;
}

/**
 * Whether the trigger event is a known trigger kind (so its label can be translated)
 *
 * @function isKnownTrigger
 * @param {String} eventName
 * @return {Boolean}
 */
export function isKnownTrigger(eventName) {
    return Boolean(eventName) && hasKind('trigger', eventName);
}

/**
 * The Grafana Explore link of a trace: Tempo's TraceQL query for the trace id, over the last 7 days
 *
 * @function grafanaTraceUrl
 * @param {String} grafanaUrl the origin of Grafana, empty when not configured
 * @param {String} traceId
 * @return {String|null} null when Grafana is not configured or there is no trace id
 */
export function grafanaTraceUrl(grafanaUrl, traceId) {
    let base = String(grafanaUrl ?? '').trim().replace(/\/+$/, '');
    if (!/^https?:\/\//i.test(base) || !traceId) {
        return null;
    }
    let state = {
        datasource: 'tempo',
        queries: [{ refId: 'A', queryType: 'traceql', query: traceId }],
        range: { from: 'now-7d', to: 'now' }
    };
    return `${base}/explore?left=${encodeURIComponent(JSON.stringify(state))}`;
}
