/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from '@ember/service';
import { task, timeout } from 'ember-concurrency';
import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import AppComponent from '../app';

/**
 * The global issue search: a select that searches issues as the user types and opens the chosen one. Used in the
 * application header and reusable elsewhere (for example in a modal).
 *
 * Arguments: @autofocus (focus the field on insert), @onSelect (called after navigation).
 *
 * @class GlobalSearch
 * @namespace Prometheus.Components
 * @extends Prometheus.Components.App
 */
export default class GlobalSearchComponent extends AppComponent {

    /**
     * Ranked issue search
     *
     * @property issueSearch
     * @type Service
     * @for GlobalSearch
     * @private
     */
    @service('search') issueSearch;

    /**
     * True when the last search ran without matching by meaning (Ares could not embed the query)
     *
     * @property semanticUnavailable
     * @type Boolean
     * @for GlobalSearch
     * @public
     */
    @tracked semanticUnavailable = false;

    /**
     * True when the last search failed; the dropdown says so instead of "no results"
     *
     * @property searchFailed
     * @type Boolean
     * @for GlobalSearch
     * @public
     */
    @tracked searchFailed = false;

    /**
     * The task that performs the search; the latest request wins. Each option carries what the dropdown shows and
     * what opening the issue needs: number and project.
     *
     * @property search
     * @type task
     * @for GlobalSearch
     * @public
     */
    search = task({ restartable: true }, async (query) => {
        await timeout(500);
        let found = null;
        try {
            found = await this.issueSearch.issues(query);
        } catch {
            // Shown as the dropdown's message
        }
        if (this.isDestroying || this.isDestroyed) {
            return [];
        }
        this.searchFailed = found === null;
        this.semanticUnavailable = found?.semanticUnavailable ?? false;
        const results = found?.results ?? [];
        return results.map(({ issue, snippet, pinned }) => ({
            id: issue.id,
            name: issue.subject,
            number: issue.issueNumber,
            status: issue.status,
            project: issue.project,
            snippet,
            pinned
        }));
    });

    /**
     * Opens the selected issue, then tells the caller
     *
     * @method itemSelected
     * @for GlobalSearch
     * @public
     */
    @action itemSelected(item) {
        if (item === null || item === undefined) {
            return;
        }
        const shortCode = item.project?.get?.('shortCode');
        if (!shortCode) {
            return;
        }
        this.router.transitionTo('app.project', shortCode);
        this.router.transitionTo('app.project.issue.page', item.number);
        if (typeof this.args.onSelect === 'function') {
            this.args.onSelect(item);
        }
    }

    /**
     * Focuses the field when @autofocus is set. It is marked `autofocus` too, so a modal dialog that opens around it
     * (showModal focuses its autofocus descendant) keeps the focus on the field rather than on its close button.
     *
     * @method focusOnInsert
     * @for GlobalSearch
     * @public
     */
    @action focusOnInsert(element) {
        if (this.args.autofocus) {
            element.setAttribute('autofocus', '');
            element.focus();
        }
    }

}
