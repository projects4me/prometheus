/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { toUserTimezone } from 'prometheus/utils/date';

const KIND_KEYS = { auto: 'auto', restore: 'restore', checkpoint: 'checkpoint' };
const LIMIT = 100;
const DAY = 'YYYY-MM-DD';

/**
 * The versions of a doc, newest first, grouped by day (Today, Yesterday, then the date), with an All / Named filter.
 * Data in, events out: it loads the versions of `@docId` and reports `@onLoaded(count)`, a click on an entry
 * `@onSelect(version)` and a filter change `@onFilter('all' | 'named')`. It has four states: skeleton, empty, no named
 * versions and an error with Retry. It does not extend AppUi::Timeline: the day groups reuse its classes, because the Timeline itself renders
 * activity blocks, which a version is not. Render it keyed on the doc id so another doc loads its own list.
 *
 * Arguments: `@docId`, `@filter` (`all` or `named`), `@selectedId`, `@onFilter`, `@onSelect`, `@onLoaded`.
 *
 * @class AppUiVersionListComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class AppUiVersionListComponent extends Component {
    @service store;

    @service intl;

    @service currentUser;

    /** The loaded versions, newest first */
    @tracked versions = [];

    @tracked isLoading = true;

    @tracked hasFailed = false;

    /** Counts the loads, so only the latest one sets the list */
    request = 0;

    constructor() {
        super(...arguments);
        this.load();
    }

    /**
     * Loads the versions of the doc; a failure shows the error state.
     *
     * @method load
     */
    @action
    async load() {
        let docId = this.args.docId;
        let request = ++this.request;
        this.isLoading = true;
        this.hasFailed = false;
        try {
            let list = await this.store.query('docversion', {
                query: `(Docversion.docId : ${docId})`,
                sort: 'Docversion.dateCreated',
                order: 'DESC',
                limit: LIMIT
            });
            if (this.isDestroying || this.isDestroyed || request !== this.request) {
                return;
            }
            this.versions = list.slice();
            this.isLoading = false;
            this.args.onLoaded?.(this.versions.length);
        } catch (error) {
            console.error('The versions of the doc could not be loaded', error);
            if (this.isDestroying || this.isDestroyed || request !== this.request) {
                return;
            }
            this.hasFailed = true;
            this.isLoading = false;
        }
    }

    get isNamedFilter() {
        return this.args.filter === 'named';
    }

    get shown() {
        return this.isNamedFilter ? this.versions.filter((version) => version.kind === 'named') : this.versions;
    }

    get isEmpty() {
        return this.versions.length === 0;
    }

    get hasNoNamed() {
        return this.isNamedFilter && this.shown.length === 0;
    }

    /**
     * The shown versions grouped by the day in the user's timezone, newest day first.
     *
     * @property groups
     * @type Array
     */
    get groups() {
        let zone = this.currentUser.user?.timezone;
        let now = Date.now();
        let today = toUserTimezone(now, zone, DAY);
        let yesterday = toUserTimezone(now - 24 * 3600 * 1000, zone, DAY);
        let groups = [];
        for (let version of this.shown) {
            let day = toUserTimezone(version.dateCreated, zone, DAY);
            let group = groups[groups.length - 1];
            if (!group || group.day !== day) {
                let label = this.dayLabel(day, today, yesterday, version.dateCreated, zone);
                group = { day, label, items: [] };
                groups.push(group);
            }
            group.items.push({
                version,
                id: version.id,
                isNamed: version.kind === 'named',
                title: this.titleOf(version),
                time: toUserTimezone(version.dateCreated, zone, 'HH:mm'),
                isSelected: String(version.id) === String(this.args.selectedId)
            });
        }
        return groups;
    }

    dayLabel(day, today, yesterday, date, zone) {
        if (day === today) {
            return this.intl.t('views.app.docs.doc.history.today');
        }
        if (day === yesterday) {
            return this.intl.t('views.app.docs.doc.history.yesterday');
        }
        return toUserTimezone(date, zone, 'MMM DD, YYYY');
    }

    titleOf(version) {
        if (version.kind === 'named' && version.name) {
            return version.name;
        }
        return this.intl.t(`views.app.docs.doc.history.kind.${KIND_KEYS[version.kind] ?? 'auto'}`);
    }

    @action
    showAll() {
        this.args.onFilter?.('all');
    }

    @action
    showNamed() {
        this.args.onFilter?.('named');
    }

    @action
    select(version) {
        this.args.onSelect?.(version);
    }
}
