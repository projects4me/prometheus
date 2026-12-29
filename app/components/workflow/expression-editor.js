/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { cached } from '@glimmer/tracking';
import { inject as service } from '@ember/service';
import { catalog as defaultCatalog } from 'prometheus/utils/transform/catalog';
import { insertAt, removeAt, replaceAt } from 'prometheus/utils/transform/tree-edit';
import treeErrors from 'prometheus/utils/transform/tree-errors';

/**
 * Edits one expression tree of the transform language (Transform doc §5, Transform D-002) as nested nodes:
 * typed literals, field references and function calls (docs/ui/components/expression-editor.md). The tree is the
 * stored form: every edit calls @onChange with a whole new tree, and a tree that isn't edited is never rewritten.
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
     * @param {Number[]} path
     * @param {*} node
     */
    @action replace(path, node) {
        this.change(replaceAt(this.tree, path, node));
    }

    /**
     * @method insert
     * @param {Number[]} path
     * @param {*} node
     */
    @action insert(path, node) {
        this.change(insertAt(this.tree, path, node));
    }

    /**
     * @method remove
     * @param {Number[]} path
     */
    @action remove(path) {
        this.change(removeAt(this.tree, path));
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
