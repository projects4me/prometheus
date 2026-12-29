/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { tracked } from '@glimmer/tracking';
import { action } from '@ember/object';
import { inject as service } from '@ember/service';
import { typesOverlap } from 'prometheus/utils/transform/types';
import {
    NODE_FORMS,
    argumentPath,
    callOf,
    emptyLiteral,
    emptyNodeFor,
    errorPath,
    functionGroupsFor,
    literalTypesFor,
    readNode
} from 'prometheus/utils/transform/tree-edit';

const WHOLE_NUMBER = /^-?\d+$/;

/**
 * One node of an expression tree in Workflow::ExpressionEditor: a form menu (value, field, function), then the
 * control of its form: a typed literal input, a field picker, or a function picker with one slot per argument,
 * each slot a nested node. It changes nothing itself: every edit goes up as @onReplace, @onInsert or @onRemove with
 * the editor path of the node it is on. Its only own state is a form chosen before it can be written (a function
 * not picked yet), a number being typed that isn't one yet and an object key that can't be written.
 *
 * A list has one slot per item and an object one slot per key, with the key as a text input; an editor path step is
 * an index in a call or a list and a key in an object.
 *
 * @class ExpressionNode
 * @namespace Prometheus.Components.Workflow
 * @extends Component
 *
 * @argument {*} value the node
 * @argument {Number[]} path the node's editor path (argument indexes from the root)
 * @argument {String} base the JSON path of the place the node is in
 * @argument {String} expects the parameter type the node is passed as; none at the root
 * @argument {String} label the accessible name of the node's input
 * @argument {Array} fields the field options, `{ label, value }`
 * @argument {TransformCatalog} catalog
 * @argument {Object} errors messages by JSON path
 * @argument {Function} onReplace called with (path, node)
 * @argument {Function} onInsert called with (path, node)
 * @argument {Function} onRemove called with (path)
 * @argument {Function} onRename called with (path, from, to) to rename a key of the object at the path
 * @argument {Function} onInvalid called when a number being typed can't be written to the tree
 */
export default class ExpressionNodeComponent extends Component {
    @service intl;

    /**
     * The value the form menu's "Function" was chosen on, until a function is picked; a slot reused for another
     * value (an argument before it removed, or @value changed) drops it
     *
     * @property choosing
     * @type Object `{ value }`
     */
    @tracked choosing = null;

    /**
     * A number field holding text that is not a whole number, with the value it was typed over; dropped once the
     * node's value is another one
     *
     * @property draft
     * @type Object `{ value, message }`
     */
    @tracked draft = null;

    /**
     * The function picker's search text
     *
     * @property search
     * @type String
     */
    @tracked search = '';

    /**
     * Why an object key typed in a row could not be written, until the next edit
     *
     * @property keyError
     * @type String
     */
    @tracked keyError = '';

    /**
     * @property read
     * @type Object readNode of the value
     */
    get choosingFunction() {
        return this.choosing !== null && this.choosing.value === this.args.value;
    }

    get draftError() {
        return this.draft !== null && this.draft.value === this.args.value ? this.draft.message : '';
    }

    get read() {
        return readNode(this.args.value);
    }

    /**
     * The form the node shows: a call while a function is being chosen
     *
     * @property form
     * @type String
     */
    get form() {
        return this.choosingFunction ? NODE_FORMS.CALL : this.read.form;
    }

    get isLiteral() {
        return this.form === NODE_FORMS.LITERAL;
    }

    get isField() {
        return this.form === NODE_FORMS.FIELD;
    }

    get isCall() {
        return this.form === NODE_FORMS.CALL;
    }

    get isList() {
        return this.form === NODE_FORMS.LIST;
    }

    get isObject() {
        return this.form === NODE_FORMS.OBJECT;
    }

    get isOther() {
        return this.form === NODE_FORMS.OTHER;
    }

    /**
     * The JSON path errors name for this node
     *
     * @property errorPath
     * @type String
     */
    get errorPath() {
        return errorPath(this.args.base ?? '', this.args.value);
    }

    /**
     * The node's message: a number being typed first, then the tree's
     *
     * @property error
     * @type String
     */
    get error() {
        return this.draftError || this.keyError || (this.args.errors ?? {})[this.errorPath] || '';
    }

    /**
     * The forms the form menu offers, `{ form, label, icon, current }`: a function only when one could fit
     *
     * @property forms
     * @type Array
     */
    get forms() {
        let forms = [
            { form: NODE_FORMS.LITERAL, icon: 'font' },
            { form: NODE_FORMS.FIELD, icon: 'tag' }
        ];
        if (this.functionGroups.length) {
            forms.push({ form: NODE_FORMS.CALL, icon: 'code' });
        }
        let expects = this.args.expects ?? 'any';
        if (typesOverlap('list', expects) || this.isList) {
            forms.push({ form: NODE_FORMS.LIST, icon: 'list-ul' });
        }
        if (typesOverlap('object', expects) || this.isObject) {
            forms.push({ form: NODE_FORMS.OBJECT, icon: 'cubes' });
        }
        return forms.map((entry) => ({
            ...entry,
            label: this.intl.t(`components.expressionEditor.forms.${entry.form}`),
            current: entry.form === this.form
        }));
    }

    /**
     * @property formIcon
     * @type String
     */
    get formIcon() {
        return { literal: 'font', field: 'tag', call: 'code', list: 'list-ul', object: 'cubes' }[this.form] ?? 'bars';
    }

    /**
     * @property formLabel
     * @type String
     */
    get formLabel() {
        return this.intl.t('components.expressionEditor.formMenu', {
            form: this.intl.t(`components.expressionEditor.forms.${this.form}`)
        });
    }

    /**
     * The literal types the type menu offers: the ones the parameter takes, and the current one
     *
     * @property literalTypes
     * @type Array `{ type, label, current }`
     */
    get literalTypes() {
        let types = literalTypesFor(this.args.expects);
        let current = this.isLiteral ? this.read.type : null;
        if (current && !types.includes(current)) {
            types = [...types, current];
        }
        return types.map((type) => ({ type, label: this.typeLabel(type), current: type === current }));
    }

    /**
     * @property literalTypeLabel
     * @type String
     */
    get literalTypeLabel() {
        return this.typeLabel(this.read.type);
    }

    typeLabel(type) {
        return this.intl.t(`components.expressionEditor.types.${type}`);
    }

    /**
     * @property literalText
     * @type String the literal's value as the input shows it
     */
    get literalText() {
        let { value } = this.read;
        return value === null || value === undefined ? '' : String(value);
    }

    /**
     * The input binds its value two-way; the edit itself goes up from its input event, so this keeps nothing
     *
     * @property literalText
     * @type String
     */
    set literalText(value) {}

    /**
     * The field options, with the node's own path when the list doesn't have it
     *
     * @property fieldOptions
     * @type Array
     */
    get fieldOptions() {
        let options = this.args.fields ?? [];
        let { path } = this.read;
        if (this.isField && path && !options.some(({ value }) => value === path)) {
            return [...options, { label: path, value: path }];
        }
        return options;
    }

    /**
     * @property selectedField
     * @type Object
     */
    get selectedField() {
        return this.fieldOptions.find(({ value }) => value === this.read.path) ?? null;
    }

    /**
     * The catalog's functions whose result fits the parameter, by group
     *
     * @property functionGroups
     * @type Array
     */
    get functionGroups() {
        return functionGroupsFor(this.args.catalog, this.args.expects);
    }

    /**
     * The picker's groups filtered by the search text, `{ name, label, functions: [{ name, signature }] }`
     *
     * @property pickerGroups
     * @type Array
     */
    get pickerGroups() {
        let search = this.search.trim().toLowerCase();
        return this.functionGroups
            .map(({ name, definitions }) => ({
                name,
                label: this.groupLabel(name),
                functions: definitions
                    .filter((definition) => !search || definition.name.toLowerCase().includes(search))
                    .map((definition) => ({ name: definition.name, signature: signature(definition) }))
            }))
            .filter(({ functions }) => functions.length);
    }

    groupLabel(name) {
        let key = `components.expressionEditor.groups.${name}`;
        return this.intl.exists(key) ? this.intl.t(key) : name;
    }

    /**
     * The called function's definition; null while choosing or when the catalog doesn't have it
     *
     * @property definition
     * @type FunctionDefinition
     */
    get definition() {
        return this.read.form === NODE_FORMS.CALL ? this.args.catalog.get(this.read.name) : null;
    }

    /**
     * @property functionLabel
     * @type String the picker button's text
     */
    get functionLabel() {
        if (this.read.form === NODE_FORMS.CALL && !this.choosingFunction) {
            return this.read.name;
        }
        return this.intl.t('components.expressionEditor.functionPick');
    }

    /**
     * @property signature
     * @type String
     */
    get signature() {
        return this.definition ? signature(this.definition) : '';
    }

    /**
     * One slot per argument of a call, item of a list or key of an object: `{ index, key, value, path, base, type,
     * label, typeHint, removeLabel, removable }`; `key` is set for an object's
     *
     * @property slots
     * @type Array
     */
    get slots() {
        if (this.choosingFunction) {
            return [];
        }
        switch (this.read.form) {
            case NODE_FORMS.CALL:
                return this.callSlots();
            case NODE_FORMS.LIST:
                return this.read.items.map((value, index) => this.itemSlot(value, index, index));
            case NODE_FORMS.OBJECT:
                return Object.keys(this.read.entries).map((key, index) => this.itemSlot(this.read.entries[key], index, key));
        }
        return [];
    }

    callSlots() {
        let definition = this.definition;
        let { args } = this.read;
        return args.map((value, index) => {
            let type = definition ? definition.paramType(index) : 'any';
            let number = index + 1;
            return {
                ...this.slotOf(value, index, index),
                type,
                label: this.intl.t('components.expressionEditor.argument', { number }),
                typeHint: this.intl.t('components.expressionEditor.argumentType', { type }),
                removeLabel: this.intl.t('components.expressionEditor.removeArgument', { number }),
                removable: Boolean(definition) && this.canRemove(definition, args.length, index)
            };
        });
    }

    itemSlot(value, index, step) {
        let isObject = this.read.form === NODE_FORMS.OBJECT;
        let name = isObject ? step : index + 1;
        return {
            ...this.slotOf(value, index, step),
            key: isObject ? step : null,
            type: 'any',
            label: this.intl.t(`components.expressionEditor.${isObject ? 'valueOf' : 'item'}`, { name }),
            typeHint: this.intl.t('components.expressionEditor.argumentType', { type: 'any' }),
            removeLabel: this.intl.t(`components.expressionEditor.${isObject ? 'removeKey' : 'removeItem'}`, { name }),
            removable: true
        };
    }

    slotOf(value, index, step) {
        return {
            index,
            key: null,
            value,
            path: [...(this.args.path ?? []), step],
            base: argumentPath(this.errorPath, step)
        };
    }

    canRemove(definition, count, index) {
        if (count <= definition.minArgs) {
            return false;
        }
        return definition.variadic ? index >= definition.params.length - 1 : index === count - 1;
    }

    /**
     * The next argument's add button text, or null when the function takes no more
     *
     * @property addLabel
     * @type String
     */
    get addLabel() {
        if (this.isList) {
            return this.intl.t('components.expressionEditor.addItem');
        }
        if (this.isObject) {
            return this.intl.t('components.expressionEditor.addKey');
        }
        let definition = this.definition;
        if (!definition || this.choosingFunction) {
            return null;
        }
        let count = this.read.args.length;
        if (definition.maxArgs !== null && count >= definition.maxArgs) {
            return null;
        }
        return this.intl.t('components.expressionEditor.addArgument', {
            number: count + 1,
            type: definition.paramType(count)
        });
    }

    /**
     * @property otherText
     * @type String an `object` node that holds no object, which the language refuses; shown, not edited
     */
    get otherText() {
        return JSON.stringify(this.args.value);
    }

    replace(node) {
        this.draft = null;
        this.keyError = '';
        this.choosing = null;
        this.args.onReplace(this.args.path ?? [], node);
    }

    /**
     * Switches the node to another form; a function waits for the picker
     *
     * @method pickForm
     * @param {Function} close closes the form menu
     * @param {String} form
     */
    @action pickForm(close, form) {
        close?.();
        if (this.choosingFunction && form === this.read.form) {
            this.choosing = null;
            return;
        }
        if (form === this.form) {
            return;
        }
        this.choosing = form === NODE_FORMS.CALL ? { value: this.args.value } : null;
        if (form === NODE_FORMS.LITERAL) {
            this.replace(emptyNodeFor(this.args.expects));
        } else if (form === NODE_FORMS.FIELD) {
            this.replace({ field: '' });
        } else if (form === NODE_FORMS.LIST) {
            this.replace([]);
        } else if (form === NODE_FORMS.OBJECT) {
            this.replace({});
        }
    }

    /**
     * @method pickLiteralType
     * @param {Function} close
     * @param {String} type
     */
    @action pickLiteralType(close, type) {
        close?.();
        if (type !== this.read.type) {
            this.replace(emptyLiteral(type));
        }
    }

    /**
     * @method inputText
     * @param {Event} event
     */
    @action inputText(event) {
        this.replace(event.target.value);
    }

    /**
     * Writes a whole number; anything else waits with a message
     *
     * @method inputInteger
     * @param {Event} event
     */
    @action inputInteger(event) {
        let text = String(event.target.value ?? '').trim();
        if (WHOLE_NUMBER.test(text) && Number.isSafeInteger(Number(text))) {
            this.replace(Number(text));
        } else {
            this.draft = { value: this.args.value, message: this.intl.t('components.expressionEditor.errors.wholeNumber') };
            this.args.onInvalid?.();
        }
    }

    /**
     * @method inputDecimal
     * @param {Event} event
     */
    @action inputDecimal(event) {
        this.replace({ decimal: String(event.target.value ?? '').trim() });
    }

    /**
     * @method toggleBoolean
     * @param {Event} event
     */
    @action toggleBoolean(event) {
        this.replace(Boolean(event.target.checked));
    }

    /**
     * @method pickField
     * @param {Object} option
     */
    @action pickField(option) {
        this.replace({ field: option?.value ?? '' });
    }

    /**
     * @method searchFunctions
     * @param {Event} event
     */
    @action searchFunctions(event) {
        this.search = event.target.value;
    }

    /**
     * Replaces the node with a call of the function, keeping the arguments that still fit
     *
     * @method pickFunction
     * @param {Function} close
     * @param {String} name
     */
    @action pickFunction(close, name) {
        close?.();
        this.search = '';
        let definition = this.args.catalog.get(name);
        let previous = this.choosingFunction ? null : this.args.value;
        this.replace(callOf(definition, previous));
    }

    /**
     * @method addArgument
     */
    @action addArgument() {
        let path = this.args.path ?? [];
        this.keyError = '';
        if (this.isList) {
            this.args.onInsert([...path, this.read.items.length], emptyNodeFor('any'));
        } else if (this.isObject) {
            this.args.onInsert([...path, this.newKey()], emptyNodeFor('any'));
        } else {
            let count = this.read.args.length;
            this.args.onInsert([...path, count], emptyNodeFor(this.definition.paramType(count)));
        }
    }

    /**
     * Writes the key typed in a row of an object; an empty or taken key is refused with a message and the row keeps
     * the key it had
     *
     * @method renameKey
     * @param {String} from
     * @param {Event} event
     */
    @action renameKey(from, event) {
        let to = event.target.value.trim();
        if (to === from) {
            event.target.value = from;
            return;
        }
        let message = to.trim() === '' ? 'required' : Object.keys(this.read.entries).includes(to) ? 'duplicateKey' : '';
        if (message) {
            event.target.value = from;
            this.keyError = this.intl.t(`components.expressionEditor.errors.${message}`);
            return;
        }
        this.keyError = '';
        this.args.onRename(this.args.path ?? [], from, to);
    }

    newKey() {
        let taken = Object.keys(this.read.entries);
        let name = 'key';
        for (let number = 2; taken.includes(name); number++) {
            name = `key${number}`;
        }
        return name;
    }

    /**
     * @method removeArgument
     * @param {Number[]} path
     */
    @action removeArgument(path) {
        this.keyError = '';
        this.args.onRemove(path);
    }
}

/**
 * A function's signature as text: optional parameters in brackets, a repeating last one with an ellipsis.
 */
function signature(definition) {
    let params = definition.params.map((type, index) => {
        let text = definition.variadic && index === definition.params.length - 1 ? `${type}…` : type;
        return index >= definition.minArgs ? `[${text}]` : text;
    });
    return `${definition.name}(${params.join(', ')}) → ${definition.returns}`;
}
