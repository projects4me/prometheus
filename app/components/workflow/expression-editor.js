/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { cached, tracked } from '@glimmer/tracking';
import { inject as service } from '@ember/service';
import { catalog as defaultCatalog } from 'prometheus/utils/transform/catalog';
import preview, { parseSample, sampleFor } from 'prometheus/utils/transform/preview';
import { insertAt, removeAt, renameKey, replaceAt } from 'prometheus/utils/transform/tree-edit';
import treeErrors from 'prometheus/utils/transform/tree-errors';

/**
 * Edits one expression tree of the transform language (Transform doc §5, Transform D-002) as nested nodes:
 * typed literals, field references and function calls (docs/ui/components/expression-editor.md). The tree is the
 * stored form: every edit calls @onChange with a whole new tree, and a tree that isn't edited is never rewritten.
 * Under the tree a preview evaluates it against a sample the person edits (utils/transform/preview.js); an
 * evaluation error shows at its node like the others.
 * The tree is checked with the transform library on every render; each problem shows at the node its JSON path
 * names, and one no node holds shows above the tree.
 *
 * @class ExpressionEditor
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {*} value the expression tree (JSON); none is the null literal
 * @argument {Function} onChange called with (tree, valid) after every edit
 * @argument {Array} fields the field paths a field node may pick, as strings or `{ path, label }`
 * @argument {TransformCatalog} catalog the function catalog; the library's when not given
 * @argument {Object} sample the sample object the preview starts from; the @fields paths, empty, when not given
 * @argument {Object} errors Gaia's validation messages keyed by JSON path
 * @argument {String} label the label above the tree
 * @argument {String} info the label's tooltip
 */
export default class ExpressionEditorComponent extends Component {
    @service intl;

    /**
     * The editor path of the root node
     *
     * @property rootPath
     * @type Array
     */
    rootPath = Object.freeze([]);

    /**
     * The sample text as edited; none until the person edits it
     *
     * @property sampleText
     * @type String
     */
    @tracked sampleText = null;

    /**
     * The last sample text that was valid JSON, which the preview keeps using while the text isn't
     *
     * @property validSample
     * @type String
     */
    validSample = null;

    /**
     * @property sample
     * @type String the sample's JSON text
     */
    get sample() {
        let initial = this.args.sample ?? sampleFor(this.fieldOptions.map(({ value }) => value));
        return this.sampleText ?? JSON.stringify(initial, null, 2);
    }

    /**
     * The textarea binds its value two-way; the edit itself goes up from its input event, so this keeps nothing
     *
     * @property sample
     * @type String
     */
    set sample(value) {}

    /**
     * @property sampleInvalid
     * @type Boolean
     */
    get sampleInvalid() {
        return !parseSample(this.sample).ok;
    }

    /**
     * The tree's value for the sample, or its error: none while the tree has problems; the last one while the
     * sample isn't valid JSON
     *
     * @property outcome
     * @type Object
     */
    @cached
    get outcome() {
        if (!this.check.valid) {
            return null;
        }
        let sample = parseSample(this.sample);
        if (!sample.ok) {
            sample = parseSample(this.validSample ?? '');
        }
        return sample.ok ? preview(this.tree, sample.value, this.catalog) : null;
    }

    /**
     * @property tree
     * @type *
     */
    get tree() {
        return this.args.value === undefined ? null : this.args.value;
    }

    /**
     * @property catalog
     * @type TransformCatalog
     */
    get catalog() {
        return this.args.catalog ?? defaultCatalog;
    }

    /**
     * The field options, `{ label, value }`
     *
     * @property fieldOptions
     * @type Array
     */
    get fieldOptions() {
        return (this.args.fields ?? []).map((field) =>
            typeof field === 'string' ? { label: field, value: field } : { label: field.label ?? field.path, value: field.path }
        );
    }

    /**
     * @property check
     * @type Object `{ problems, nodePaths, valid }` of treeErrors
     */
    @cached
    get check() {
        return this.checkTree(this.tree);
    }

    /**
     * The message of every problem by JSON path: Gaia's, then the editor's own on top
     *
     * @property errors
     * @type Object
     */
    get errors() {
        let errors = { ...(this.args.errors ?? {}) };
        for (let problem of this.check.problems) {
            errors[problem.path] = problem.message ?? this.intl.t(`components.expressionEditor.errors.${problem.code}`);
        }
        if (this.outcome && !this.outcome.ok) {
            errors[this.outcome.path ?? ''] = this.outcome.message;
        }
        return errors;
    }

    /**
     * The messages no node of the tree holds
     *
     * @property otherErrors
     * @type Array
     */
    get otherErrors() {
        let { nodePaths } = this.check;
        return Object.entries(this.errors)
            .filter(([path]) => !nodePaths.has(path))
            .map(([path, message]) => ({ path, message }));
    }

    /**
     * @method replace
     * @param {Array<Number|String>} path
     * @param {*} node
     */
    @action replace(path, node) {
        this.change(replaceAt(this.tree, path, node));
    }

    /**
     * @method insert
     * @param {Array<Number|String>} path
     * @param {*} node
     */
    @action insert(path, node) {
        this.change(insertAt(this.tree, path, node));
    }

    /**
     * @method remove
     * @param {Array<Number|String>} path
     */
    @action remove(path) {
        this.change(removeAt(this.tree, path));
    }

    /**
     * @method rename
     * @param {Array<Number|String>} path the object's editor path
     * @param {String} from
     * @param {String} to
     */
    @action rename(path, from, to) {
        this.change(renameKey(this.tree, path, from, to));
    }

    /**
     * @method editSample
     * @param {String} text
     */
    @action editSample(text) {
        if (parseSample(text).ok) {
            this.validSample = text;
        }
        this.sampleText = text;
    }

    /**
     * A number being typed that can't be written yet: the tree stays as it is, but is not valid
     *
     * @method invalid
     */
    @action invalid() {
        this.args.onChange?.(this.tree, false);
    }

    checkTree(tree) {
        return treeErrors(tree, { catalog: this.catalog, fields: this.fieldOptions.map(({ value }) => value) });
    }

    change(tree) {
        let { valid } = this.checkTree(tree);
        this.args.onChange?.(tree, valid);
    }
}
