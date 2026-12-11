/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller, { inject as controller } from '@ember/controller';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import UrlState from 'prometheus/utils/state/url-state';
import AsyncResource from 'prometheus/utils/state/async-resource';
import { loadTotals } from 'prometheus/utils/docs/ai-usage-loader';
import { filterKind, summarise, byDoc, byDay } from 'prometheus/utils/docs/ai-usage';

const DAY = 24 * 60 * 60 * 1000;
const DEFAULT_DAYS = 30;
const KINDS = ['all', 'asked', 'proactive'];
const DAY_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Whether a value is a real calendar day as YYYY-MM-DD
 *
 * @method isValidDay
 * @param {String} value
 * @return {Boolean}
 */
function isValidDay(value) {
    return DAY_FORMAT.test(value) && !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

/**
 * The page state kept in the URL. An empty `from` or `to` means the default range (the last 30 days, UTC).
 *
 * @property URL_PARAMS
 * @type Object
 */
export const URL_PARAMS = {
    from: { default: '', type: 'string' },
    to: { default: '', type: 'string' },
    kind: { default: 'all', type: 'string' },
    doc: { default: '', type: 'string' }
};

/**
 * A UTC date as YYYY-MM-DD
 *
 * @method isoDay
 * @param {Number} time
 * @return {String}
 */
function isoDay(time) {
    return new Date(time).toISOString().slice(0, 10);
}

/**
 * The AI usage page of a project, or of one doc of it, over a date range. The filters live in the URL; the
 * totals are loaded for the range and the doc, and the kind is applied on the client.
 *
 * @class Usage
 * @namespace Prometheus.Controllers
 * @module App.Project.Docs
 * @extends Controller
 */
export default class AppProjectDocsUsageController extends Controller {
    @service store;

    @service intl;

    @service trackedProject;

    @controller('app.project.docs') docsController;

    queryParams = ['from', 'to', 'kind', 'doc'];

    @tracked from = '';

    @tracked to = '';

    @tracked kind = 'all';

    @tracked doc = '';

    urlState = new UrlState(this, { schema: URL_PARAMS, routeName: 'app.project.docs.usage' });

    /**
     * The totals of the range; the latest request wins
     *
     * @property resource
     * @type AsyncResource
     */
    resource = new AsyncResource({ owner: this, load: (params) => loadTotals(this.store, params) });

    constructor() {
        super(...arguments);
        this.urlState.onChange((values, changed) => {
            // the kind is applied on the client; the range and the doc need new rows
            if (changed.some((name) => name !== 'kind')) {
                this.reload();
            }
        });
    }

    /** The first day of the range */
    get fromDay() {
        return this.from || isoDay(Date.now() - (DEFAULT_DAYS - 1) * DAY);
    }

    /** The last day of the range */
    get toDay() {
        return this.to || isoDay(Date.now());
    }

    /** The kind, one of all, asked or proactive */
    get activeKind() {
        return KINDS.includes(this.kind) ? this.kind : 'all';
    }

    /** The options of the kind control */
    get kindOptions() {
        return KINDS.map((value) => ({ value, label: this.intl.t(`views.app.docs.usage.kind.${value}`) }));
    }

    /** Whether From is after To: the range is not loaded and the field says why */
    get isRangeInvalid() {
        return !isValidDay(this.fromDay) || !isValidDay(this.toDay) || this.fromDay > this.toDay;
    }

    /** The picked doc id; anything that is not a number is ignored */
    get docId() {
        return /^\d+$/.test(this.doc) ? this.doc : '';
    }

    /** The message of the From field */
    get rangeMessage() {
        return this.isRangeInvalid ? this.intl.t('views.app.docs.usage.rangeInvalid') : '';
    }

    /** The docs of the project as picker options */
    get docOptions() {
        return this.docsController.docs.map((doc) => ({ value: String(doc.id), label: doc.title }));
    }

    /** The picked doc as an option, null for the whole project */
    get selectedDoc() {
        return this.docId ? this.docOption(this.docId) : null;
    }

    /**
     * The option of a doc id; a doc that is not in the list shows its number
     *
     * @method docOption
     * @param {String} id
     * @return {Object}
     */
    docOption(id) {
        return this.docOptions.find((option) => option.value === String(id))
            ?? { value: String(id), label: this.intl.t('views.app.docs.usage.docFallback', { id }) };
    }

    get rows() {
        return filterKind(this.resource.value ?? [], this.activeKind);
    }

    /** The totals of the rows of the range */
    get summary() {
        return summarise(this.rows);
    }

    /** The tiles of the page */
    get tiles() {
        let { summary } = this;
        let t = (key, options) => this.intl.t(`views.app.docs.usage.tiles.${key}`, options);
        return [
            {
                key: 'acceptance', label: t('acceptance'), value: this.percent(summary.acceptance),
                detail: t('acceptanceDetail', { accepted: summary.accepted, decided: summary.decided })
            },
            {
                key: 'edited', label: t('edited'), value: String(summary.edited),
                detail: t('editedDetail', { share: this.percent(summary.editedShare) })
            },
            { key: 'rejected', label: t('rejected'), value: String(summary.rejected) },
            { key: 'expired', label: t('expired'), value: String(summary.expired) },
            {
                key: 'optouts', label: t('optouts'), value: String(summary.optOuts),
                detail: t('optoutsDetail', { count: summary.optedOutNow })
            }
        ];
    }

    /** The table rows: the docs with a total row, or the days, newest first */
    get tableRows() {
        if (this.docId) {
            return byDay(this.rows).reverse().map((group) => this.tableRow(group.day, group.day, group.summary));
        }
        let rows = byDoc(this.rows).map((group) => ({
            ...this.tableRow(group.docId, group.docId, group.summary),
            docId: group.docId,
            title: this.docOption(group.docId).label
        }));
        if (rows.length) {
            rows.push({ ...this.tableRow('total', this.intl.t('views.app.docs.usage.total'), this.summary), isTotal: true });
        }
        return rows;
    }

    tableRow(id, name, summary) {
        return {
            id,
            name,
            runs: summary.runs,
            accepted: summary.accepted,
            edited: summary.edited,
            rejected: summary.rejected,
            expired: summary.expired,
            acceptance: this.percent(summary.acceptance),
            optOuts: summary.optOuts
        };
    }

    /** The columns of the table; the first one is the page or the day */
    get columns() {
        let t = (key) => this.intl.t(`views.app.docs.usage.columns.${key}`);
        let numeric = (key) => ({ key, label: t(key), role: 'end' });
        return [
            { key: 'name', label: t(this.docId ? 'day' : 'page'), role: 'main' },
            numeric('runs'), numeric('accepted'), numeric('edited'), numeric('rejected'), numeric('expired'),
            numeric('acceptance'), numeric('optOuts')
        ];
    }

    get isLoading() {
        return this.resource.isLoading;
    }

    get hasError() {
        return Boolean(this.resource.error) && !this.resource.isLoading;
    }

    /** Whether a load finished and the range has no rows at all */
    get isEmpty() {
        return !this.isRangeInvalid && this.resource.params !== undefined && !this.isLoading && !this.hasError && this.resource.value?.length === 0;
    }

    get isLoaded() {
        return !this.isRangeInvalid && this.resource.params !== undefined && !this.isLoading && !this.hasError && !this.isEmpty;
    }

    /**
     * A rate as a whole percent, a dash when there is nothing to divide
     *
     * @method percent
     * @param {Number|null} rate
     * @return {String}
     */
    percent(rate) {
        return rate === null || rate === undefined ? '—' : `${Math.round(rate * 100)}%`;
    }

    /**
     * Loads the totals of the range and the doc; a range that ends before it starts loads nothing
     *
     * @method reload
     * @return {Promise}
     */
    @action
    reload() {
        if (this.isRangeInvalid) {
            this.resource.reset();
            return Promise.resolve();
        }
        return this.resource.run({
            projectId: this.trackedProject.getProjectId(),
            docId: this.docId || undefined,
            from: this.fromDay,
            to: this.toDay
        });
    }

    @action
    setFrom(value) {
        this.urlState.set({ from: value ?? '' });
    }

    @action
    setTo(value) {
        this.urlState.set({ to: value ?? '' });
    }

    @action
    setKind(value) {
        this.urlState.set({ kind: value });
    }

    @action
    setDoc(option) {
        this.urlState.set({ doc: option?.value ? String(option.value) : '' });
    }

    @action
    clearDoc() {
        this.urlState.set({ doc: '' });
    }

    /** Drops the loaded totals when the page is left */
    resetPage() {
        this.resource.reset();
    }
}
