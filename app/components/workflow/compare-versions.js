/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { format as formatDate, isValid } from 'prometheus/utils/date';
import { diffVersions } from 'prometheus/utils/workflow/version-diff';
import { normaliseSnapshot } from 'prometheus/utils/workflow/snapshot';
import { configFields } from 'prometheus/utils/workflow/node-config';
import { kindLabelKey, portLabelKey } from 'prometheus/utils/workflow/node-catalog';

const DRAFT = 'draft';

/**
 * Shows what changed between two versions of a workflow (or a version and the saved draft) as a change list:
 * steps added, removed and changed (with the settings), and connections added and removed.
 *
 * Arguments: `@versions` (Workflowversion records), `@draft` (the saved draft snapshot), `@viewed` (the open
 * version's number, if any), `@activeNumber`, `@hasUnsavedChanges`, `@onClose`.
 *
 * @class CompareVersions
 * @namespace Prometheus.Components.Workflow
 * @extends Glimmer.Component
 */
export default class WorkflowCompareVersionsComponent extends Component {
    /**
     * @property intl
     * @type Ember.Service
     * @public
     */
    @service intl;

    /**
     * The "from" entry: `draft` or a version number
     *
     * @property from
     * @type String
     * @public
     */
    @tracked from;

    /**
     * The "to" entry: `draft` or a version number
     *
     * @property to
     * @type String
     * @public
     */
    @tracked to;

    constructor() {
        super(...arguments);
        let numbers = this.numbers;
        let viewed = this.args.viewed ? String(this.args.viewed) : null;
        let anchor = viewed ?? (this.args.activeNumber ? String(this.args.activeNumber) : numbers[0]);
        this.to = viewed ?? DRAFT;
        let before = numbers.filter(number => Number(number) < Number(anchor))[0];
        this.from = before ?? (viewed ? DRAFT : anchor);
    }

    /**
     * The version numbers, newest first
     *
     * @property numbers
     * @type Array
     * @public
     */
    get numbers() {
        return (this.args.versions ?? []).map(version => String(version.number)).sort((a, b) => Number(b) - Number(a));
    }

    /**
     * Draft first, then every version newest first
     *
     * @property options
     * @type Array
     * @public
     */
    get options() {
        let versions = [...(this.args.versions ?? [])].sort((a, b) => Number(b.number) - Number(a.number));
        return [
            { value: DRAFT, label: this.intl.t('views.app.workflow.editor.switcherDraft') },
            ...versions.map(version => ({
                value: String(version.number),
                label: this.intl.t('views.app.workflow.compare.option', { version: version.number, date: this._date(version.publishedAt) })
            }))
        ];
    }

    /**
     * @property selectedFrom
     * @type Object
     * @public
     */
    get selectedFrom() {
        return this.options.find(option => option.value === this.from);
    }

    /**
     * @property selectedTo
     * @type Object
     * @public
     */
    get selectedTo() {
        return this.options.find(option => option.value === this.to);
    }

    /**
     * @property isSame
     * @type Boolean
     * @public
     */
    get isSame() {
        return this.from === this.to;
    }

    /**
     * @property sameMessage
     * @type String
     * @public
     */
    get sameMessage() {
        return this.isSame ? this.intl.t('views.app.workflow.compare.same') : '';
    }

    /**
     * The change list between the two entries, null while they are the same
     *
     * @property diff
     * @type Object
     * @public
     */
    get diff() {
        if (this.isSame) {
            return null;
        }
        let from = this._snapshot(this.from);
        let to = this._snapshot(this.to);
        return from && to ? diffVersions(from, to) : null;
    }

    /**
     * True when the two entries differ but one of them can't be read (the draft isn't loaded, or a version is gone)
     *
     * @property unavailable
     * @type Boolean
     * @public
     */
    get unavailable() {
        return !this.isSame && !this.diff;
    }

    /**
     * The summary line, empty when nothing changed
     *
     * @property summary
     * @type String
     * @public
     */
    get summary() {
        let { steps, connections } = this.diff;
        return this.intl.t('views.app.workflow.compare.summary', {
            added: steps.added.length,
            removed: steps.removed.length,
            changed: steps.changed.length,
            connectionsAdded: connections.added.length,
            connectionsRemoved: connections.removed.length
        });
    }

    /**
     * Added and removed steps as rows for the Steps list (changed steps are in `changedSections`)
     *
     * @property stepRows
     * @type Array
     * @public
     */
    get stepRows() {
        let { steps } = this.diff;
        let row = (step, state) => ({ ...step, state, label: this._stepName(step), kind: this._kindName(step.kind) });
        return [...steps.added.map(step => row(step, 'added')), ...steps.removed.map(step => row(step, 'removed'))];
    }

    /**
     * The changed steps as accordion sections keyed by step id, each with its changed settings
     *
     * @property changedSections
     * @type Object
     * @public
     */
    get changedSections() {
        let sections = {};
        this.diff.steps.changed.forEach(step => {
            sections[step.id] = {
                label: this._stepName(step),
                kind: this._kindName(step.kind),
                changes: step.changes.map(change => ({
                    label: this._changeLabel(step, change),
                    from: this._format(change, change.from),
                    to: this._format(change, change.to)
                }))
            };
        });
        return sections;
    }

    /**
     * Added and removed connections as rows
     *
     * @property connectionRows
     * @type Array
     * @public
     */
    get connectionRows() {
        let { connections } = this.diff;
        let row = (connection, state) => ({
            id: `${state}-${connection.id}`,
            state,
            text: this.intl.t('views.app.workflow.compare.connection', {
                from: this._stepName(connection.from),
                port: this._portName(connection.port),
                to: this._stepName(connection.to)
            })
        });
        return [...connections.added.map(connection => row(connection, 'added')), ...connections.removed.map(connection => row(connection, 'removed'))];
    }

    /**
     * @property stepCount
     * @type Number
     * @public
     */
    get stepCount() {
        let { steps } = this.diff;
        return steps.added.length + steps.removed.length + steps.changed.length;
    }

    /**
     * @property connectionCount
     * @type Number
     * @public
     */
    get connectionCount() {
        let { connections } = this.diff;
        return connections.added.length + connections.removed.length;
    }

    /**
     * @method pickFrom
     * @param {Object} option
     * @public
     */
    @action pickFrom(option) {
        this.from = option?.value ?? this.from;
    }

    /**
     * @method pickTo
     * @param {Object} option
     * @public
     */
    @action pickTo(option) {
        this.to = option?.value ?? this.to;
    }

    _snapshot(entry) {
        if (entry === DRAFT) {
            return this.args.draft ?? null;
        }
        let version = (this.args.versions ?? []).find(item => String(item.number) === entry);
        return version?.graph ? normaliseSnapshot(version.graph) : null;
    }

    _date(value) {
        return value && isValid(value) ? formatDate(value, 'YYYY-MM-DD') : '';
    }

    _kindName(kind) {
        let key = kindLabelKey(kind);
        return this.intl.exists(key) ? this.intl.t(key) : String(kind);
    }

    _stepName(step) {
        return step.name || this._kindName(step.kind);
    }

    _portName(port) {
        let key = portLabelKey(port);
        return key && this.intl.exists(key) ? this.intl.t(key) : port;
    }

    _changeLabel(step, change) {
        if (change.field === 'name') {
            return this.intl.t('views.app.workflow.fields.name');
        }
        if (change.field === 'kind') {
            return this.intl.t('views.app.workflow.fields.kind');
        }
        let field = configFields(step.category, step.kind).find(item => item.name === change.key);
        let key = `views.app.workflow.config.${field?.label ?? change.key}`;
        return this.intl.exists(key) ? this.intl.t(key) : change.key;
    }

    _format(change, value) {
        if (value === null || value === undefined || value === '') {
            return { text: this.intl.t('views.app.workflow.compare.empty'), block: false };
        }
        if (change.field === 'kind') {
            return { text: this._kindName(value), block: false };
        }
        let text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
        return { text, block: typeof value !== 'string' || text.includes('\n') || text.length > 60 };
    }
}
