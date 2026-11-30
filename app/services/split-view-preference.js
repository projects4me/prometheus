/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service, { service } from '@ember/service';
import { normalizeLayout } from 'prometheus/utils/split-view-layout';

/**
 * The prefix of the localStorage keys that keep split view layouts.
 *
 * @property SPLIT_VIEW_STORAGE_PREFIX
 * @type String
 * @final
 */
export const SPLIT_VIEW_STORAGE_PREFIX = 'split-view';

/**
 * Keeps each split view's layout (pane widths, collapsed panes, the expanded pane) in browser storage, per user and
 * per page, until the user's account has a setting for it (prometheus CLAUDE.md, docs/ui/patterns/split-view.md).
 * Storage that can't be read means the default layout; storage that can't be written (private mode, full storage)
 * just doesn't keep the layout.
 *
 * @class SplitViewPreferenceService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class SplitViewPreferenceService extends Service {

    /**
     * Gives the signed-in user, whose layouts these are.
     *
     * @property currentUser
     * @type Ember.Service
     * @for SplitViewPreferenceService
     * @private
     */
    @service currentUser;

    /**
     * The storage to use; localStorage when not set. Reading window.localStorage itself can throw, so it is read
     * lazily.
     *
     * @property storage
     * @type Storage
     * @for SplitViewPreferenceService
     * @public
     */
    storage = null;

    /**
     * The layout kept for a page, or the default layout.
     *
     * @method read
     * @param {String} storageKey the page's key
     * @return {Object} `{ widths, collapsed, expanded }`
     * @public
     */
    read(storageKey) {
        try {
            let value = this._storage().getItem(this.keyFor(storageKey));
            return normalizeLayout(value ? JSON.parse(value) : null);
        } catch {
            return normalizeLayout(null);
        }
    }

    /**
     * Keeps the layout of a page.
     *
     * @method write
     * @param {String} storageKey the page's key
     * @param {Object} layout `{ widths, collapsed, expanded }`
     * @public
     */
    write(storageKey, layout) {
        try {
            this._storage().setItem(this.keyFor(storageKey), JSON.stringify(normalizeLayout(layout)));
        } catch {
            // The layout just isn't kept.
        }
    }

    /**
     * The storage key of a page's layout for the signed-in user (`split-view:<user id>:<page key>`).
     *
     * @method keyFor
     * @param {String} storageKey the page's key
     * @return {String}
     * @public
     */
    keyFor(storageKey) {
        let userId = this.currentUser?.user?.id ?? 'anonymous';
        return `${SPLIT_VIEW_STORAGE_PREFIX}:${userId}:${storageKey}`;
    }

    /**
     * The storage to use.
     *
     * @method _storage
     * @return {Storage}
     * @private
     */
    _storage() {
        return this.storage ?? window.localStorage;
    }
}
