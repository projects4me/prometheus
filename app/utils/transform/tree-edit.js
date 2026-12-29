/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { childPath } from 'prometheus/utils/transform/validate';
import { isPlainObject, typesOverlap } from 'prometheus/utils/transform/types';

/**
 * Reading and editing expression trees (Transform doc §5, Transform D-002) for
 * the expression editor. A tree is edited as JSON: every edit returns a new
 * tree and leaves the parts it doesn't touch as they were, so a tree that is
 * opened and not changed is written back exactly as it came.
 *
 * A node is addressed by an editor path, the list of argument indexes from the
 * root: `[]` is the root, `[0, 2]` the third argument of the root call's first
 * argument.
 *
 * @class TreeEdit
 */

/**
 * The node forms the editor builds.
 *
 * @property NODE_FORMS
 * @type {Object}
 */
export const NODE_FORMS = Object.freeze({
  LITERAL: 'literal',
  FIELD: 'field',
  CALL: 'call',
  OTHER: 'other',
});

/**
 * The literal types the editor writes, in menu order.
 *
 * @property LITERAL_TYPES
 * @type {String[]}
 */
export const LITERAL_TYPES = Object.freeze([
  'string',
  'integer',
  'decimal',
  'boolean',
  'null',
]);

/**
 * Reads one node of a tree into what its editor shows:
 * - literal: `{ form, type, value }`, with `type` one of LITERAL_TYPES (a decimal's value is its digits);
 * - field: `{ form, path }`;
 * - call: `{ form, name, args }`;
 * - other (a list or an object, edited elsewhere): `{ form, value }`.
 *
 * @method readNode
 * @param {*} node
 * @return {Object}
 */
export function readNode(node) {
  if (Array.isArray(node)) {
    return { form: NODE_FORMS.OTHER, value: node };
  }
  if (isPlainObject(node)) {
    let keys = Object.keys(node);
    if (keys.length !== 1 || keys[0] === 'object') {
      return { form: NODE_FORMS.OTHER, value: node };
    }
    let [key] = keys;
    if (key === 'field') {
      return { form: NODE_FORMS.FIELD, path: node.field };
    }
    if (key === 'decimal') {
      return { form: NODE_FORMS.LITERAL, type: 'decimal', value: node.decimal };
    }

    return {
      form: NODE_FORMS.CALL,
      name: key,
      args: Array.isArray(node[key]) ? node[key] : [],
    };
  }

  return { form: NODE_FORMS.LITERAL, type: literalType(node), value: node };
}

/**
 * Writes what readNode gives back as a tree node.
 *
 * @method writeNode
 * @param {Object} read
 * @return {*}
 */
export function writeNode(read) {
  switch (read.form) {
    case NODE_FORMS.FIELD:
      return { field: read.path };
    case NODE_FORMS.CALL:
      return { [read.name]: [...read.args] };
    case NODE_FORMS.LITERAL:
      return read.type === 'decimal' ? { decimal: read.value } : read.value;
  }

  return read.value;
}

function literalType(value) {
  if (value === null) {
    return 'null';
  }
  if (typeof value === 'boolean') {
    return 'boolean';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'decimal';
  }

  return 'string';
}

/**
 * A new literal of a type: the empty string, 0, `{"decimal": "0"}`, false or null.
 *
 * @method emptyLiteral
 * @param {String} type One of LITERAL_TYPES
 * @return {*}
 */
export function emptyLiteral(type) {
  switch (type) {
    case 'string':
      return '';
    case 'integer':
      return 0;
    case 'decimal':
      return { decimal: '0' };
    case 'boolean':
      return false;
  }

  return null;
}

/**
 * The literal types a value of the parameter type may be written as. Null
 * passes every type check, so it is always offered.
 *
 * @method literalTypesFor
 * @param {String} [type] The parameter type; none at the root
 * @return {String[]}
 */
export function literalTypesFor(type = 'any') {
  return LITERAL_TYPES.filter((name) => typesOverlap(name, type));
}

/**
 * The node a new argument of the parameter type starts as: an empty literal of
 * the first literal type the parameter takes.
 *
 * @method emptyNodeFor
 * @param {String} [type]
 * @return {*}
 */
export function emptyNodeFor(type = 'any') {
  return emptyLiteral(literalTypesFor(type)[0]);
}

/**
 * The catalog's functions whose result could be passed as the parameter type,
 * by group in the catalog's group order: `[{ name, definitions }]`, empty groups left out.
 *
 * @method functionGroupsFor
 * @param {TransformCatalog} catalog
 * @param {String} [type]
 * @return {Object[]}
 */
export function functionGroupsFor(catalog, type = 'any') {
  let groups = [];
  for (let [name, definitions] of catalog.groups) {
    let fitting = definitions.filter((definition) =>
      typesOverlap(definition.returns, type),
    );
    if (fitting.length) {
      groups.push({ name, definitions: fitting });
    }
  }

  return groups;
}

/**
 * A call of the function that keeps the first arguments of the node it
 * replaces while their types still fit, and fills the remaining required ones
 * with empty nodes.
 *
 * @method callOf
 * @param {FunctionDefinition} definition
 * @param {*} [previous] The node the call replaces
 * @return {Object}
 */
export function callOf(definition, previous) {
  let read = readNode(previous);
  let kept = [];
  let max = definition.maxArgs ?? Infinity;
  for (let argument of read.form === NODE_FORMS.CALL ? read.args : []) {
    if (
      kept.length >= max ||
      !typesOverlap(knownType(argument), definition.paramType(kept.length))
    ) {
      break;
    }
    kept.push(argument);
  }
  while (kept.length < definition.minArgs) {
    kept.push(emptyNodeFor(definition.paramType(kept.length)));
  }

  return { [definition.name]: kept };
}

/**
 * The type a node is known to have before evaluation, as far as the tree
 * alone tells (a call's result type is the catalog's, so it counts as any).
 */
function knownType(node) {
  let read = readNode(node);

  return read.form === NODE_FORMS.LITERAL ? read.type : 'any';
}

/**
 * The JSON path errors name for the node at a base path (Transform D-003):
 * a field, decimal, object form or call adds its key, e.g. `concat[0].field`;
 * a plain literal, list or object is at its base.
 *
 * @method errorPath
 * @param {String} base The path of the place the node is in
 * @param {*} node
 * @return {String}
 */
export function errorPath(base, node) {
  if (isPlainObject(node)) {
    let keys = Object.keys(node);
    if (keys.length === 1) {
      return childPath(base, keys[0]);
    }
  }

  return base;
}

/**
 * The JSON path of a call's argument.
 *
 * @method argumentPath
 * @param {String} callPath The call's error path (errorPath of the call)
 * @param {Number} index
 * @return {String}
 */
export function argumentPath(callPath, index) {
  return childPath(callPath, index);
}

function argumentsOf(node) {
  let read = readNode(node);
  if (read.form !== NODE_FORMS.CALL) {
    throw new Error('Only a function call has arguments');
  }

  return read;
}

/**
 * @method nodeAt
 * @param {*} tree
 * @param {Number[]} path
 * @return {*} The node at the path
 */
export function nodeAt(tree, path) {
  return path.reduce((node, index) => argumentsOf(node).args[index], tree);
}

function editArguments(tree, path, edit) {
  if (path.length === 0) {
    let read = argumentsOf(tree);
    let args = [...read.args];
    edit(args);

    return writeNode({ ...read, args });
  }
  let [index, ...rest] = path;
  let read = argumentsOf(tree);
  let args = [...read.args];
  args[index] = editArguments(args[index], rest, edit);

  return writeNode({ ...read, args });
}

function parentOf(path) {
  if (path.length === 0) {
    throw new Error('The root has no parent');
  }

  return [path.slice(0, -1), path[path.length - 1]];
}

/**
 * Replaces the node at a path.
 *
 * @method replaceAt
 * @param {*} tree
 * @param {Number[]} path
 * @param {*} node
 * @return {*} The new tree
 */
export function replaceAt(tree, path, node) {
  if (path.length === 0) {
    return node;
  }
  let [parent, index] = parentOf(path);

  return editArguments(tree, parent, (args) => {
    args[index] = node;
  });
}

/**
 * Inserts a node before the argument at a path (at the end when the index is
 * the argument count).
 *
 * @method insertAt
 * @param {*} tree
 * @param {Number[]} path
 * @param {*} node
 * @return {*} The new tree
 */
export function insertAt(tree, path, node) {
  let [parent, index] = parentOf(path);

  return editArguments(tree, parent, (args) => {
    args.splice(index, 0, node);
  });
}

/**
 * Removes the argument at a path.
 *
 * @method removeAt
 * @param {*} tree
 * @param {Number[]} path
 * @return {*} The new tree
 */
export function removeAt(tree, path) {
  let [parent, index] = parentOf(path);

  return editArguments(tree, parent, (args) => {
    args.splice(index, 1);
  });
}
