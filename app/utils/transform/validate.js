/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { catalog as defaultCatalog } from 'prometheus/utils/transform/catalog';
import { ERROR_CODES, TransformError } from 'prometheus/utils/transform/errors';
import { transformLimits } from 'prometheus/utils/transform/limits';
import {
  Decimal,
  MAX_INTEGER,
  isPlainObject,
  isWellFormed,
  setOwn,
  typeOf,
  typesOverlap,
} from 'prometheus/utils/transform/types';

/**
 * The kinds of node a validated tree has.
 *
 * @property NODE_KINDS
 * @type {Object}
 */
export const NODE_KINDS = Object.freeze({
  LITERAL: 'literal',
  FIELD: 'field',
  CALL: 'call',
  LIST: 'list',
  OBJECT: 'object',
});

/**
 * A field path: names joined by dots, none of them empty or holding white space.
 */
const FIELD_PATTERN = /^[^.\s]+(\.[^.\s]+)*$/u;

const PLAIN_KEY = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * The JSON path below a node's path (Transform D-003): `.key` (or `["key"]`
 * when the key is not a plain name) for an object key, `[n]` for a list index.
 * At the root a plain key has no dot, e.g. `concat[1].field`.
 *
 * @method childPath
 * @param {String} base
 * @param {Number|String} step
 * @return {String}
 */
export function childPath(base, step) {
  if (typeof step === 'number') {
    return `${base}[${step}]`;
  }
  if (PLAIN_KEY.test(step)) {
    return base === '' ? step : `${base}.${step}`;
  }

  return `${base}[${JSON.stringify(step)}]`;
}

/**
 * One node of a validated tree, with the path errors on it report.
 * - literal: `value` is the constant (a Decimal for `{"decimal": ...}`);
 * - field: `value` is the path's segments;
 * - call: `value` is the FunctionDefinition, `children` the arguments;
 * - list: `children` the items; object: `children` the values, by key.
 */
function expressionNode(kind, value, children, path) {
  return Object.freeze({ kind, value, children, path });
}

function invalid(path, message) {
  return new TransformError(ERROR_CODES.INVALID_EXPRESSION, path, message);
}

/**
 * Checks a JSON expression tree against the language and the catalog, as
 * Gaia's `ExpressionValidator` (Transform doc §2, §5; Transform D-002).
 */
class ExpressionValidator {
  constructor(catalog, limits) {
    this.catalog = catalog;
    this.limits = limits;
    this.nodes = 0;
  }

  node(value, base) {
    if (isPlainObject(value)) {
      let keys = Object.keys(value);
      if (keys.length === 1) {
        return this.form(keys[0], value[keys[0]], childPath(base, keys[0]));
      }
      this.count(base);

      return expressionNode(
        NODE_KINDS.OBJECT,
        null,
        this.children(value, base),
        base,
      );
    }
    this.count(base);
    if (Array.isArray(value)) {
      return expressionNode(
        NODE_KINDS.LIST,
        null,
        this.children(value, base),
        base,
      );
    }

    return expressionNode(
      NODE_KINDS.LITERAL,
      this.scalar(value, base),
      [],
      base,
    );
  }

  form(key, argument, path) {
    this.count(path);
    switch (key) {
      case 'field':
        if (typeof argument !== 'string' || !FIELD_PATTERN.test(argument)) {
          throw invalid(
            path,
            'A field reference must be a dotted path such as "issue.name"',
          );
        }

        return expressionNode(
          NODE_KINDS.FIELD,
          Object.freeze(argument.split('.')),
          [],
          path,
        );
      case 'decimal':
        if (!Decimal.isValid(argument)) {
          throw invalid(path, 'A decimal must be a string such as "12.50"');
        }

        return expressionNode(
          NODE_KINDS.LITERAL,
          new Decimal(argument),
          [],
          path,
        );
      case 'object':
        // An empty list is accepted as an empty object, as PHP cannot tell them apart
        if (
          !isPlainObject(argument) &&
          !(Array.isArray(argument) && argument.length === 0)
        ) {
          throw invalid(path, '"object" must hold a JSON object');
        }

        return expressionNode(
          NODE_KINDS.OBJECT,
          null,
          this.children(argument, path),
          path,
        );
    }

    return this.call(key, argument, path);
  }

  call(name, args, path) {
    let definition = this.catalog.get(name);
    if (definition === null) {
      throw new TransformError(
        ERROR_CODES.UNKNOWN_FUNCTION,
        path,
        `Unknown function "${name}"`,
      );
    }
    if (!Array.isArray(args)) {
      throw invalid(path, `The arguments of "${name}" must be a JSON array`);
    }
    if (!definition.acceptsCount(args.length)) {
      let max = definition.maxArgs;
      let expected =
        max === definition.minArgs
          ? max
          : `${definition.minArgs} to ${max ?? 'any number of'}`;
      throw new TransformError(
        ERROR_CODES.ARITY_MISMATCH,
        path,
        `"${name}" takes ${expected} arguments, not ${args.length}`,
      );
    }
    let children = this.children(args, path);
    children.forEach((child, index) => {
      let type = definition.paramType(index);
      let known = knownType(child);
      if (!typesOverlap(known, type)) {
        throw new TransformError(
          ERROR_CODES.TYPE_MISMATCH,
          child.path,
          `Argument ${index + 1} of "${name}" must be ${type}, not ${known}`,
        );
      }
    });

    return expressionNode(NODE_KINDS.CALL, definition, children, path);
  }

  children(values, base) {
    if (Array.isArray(values)) {
      return Object.freeze(
        values.map((value, index) => this.node(value, childPath(base, index))),
      );
    }
    let children = {};
    for (let key of Object.keys(values)) {
      setOwn(children, key, this.node(values[key], childPath(base, key)));
    }

    return Object.freeze(children);
  }

  scalar(value, path) {
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || !Number.isInteger(value)) {
        throw invalid(
          path,
          'A number with a fraction must be written as {"decimal": "..."}',
        );
      }
      if (Math.abs(value) > MAX_INTEGER) {
        throw invalid(path, 'An integer must be within ±2^53');
      }

      return value === 0 ? 0 : value;
    }
    if (typeof value === 'string') {
      if (!isWellFormed(value)) {
        throw invalid(path, 'A string must be valid UTF-8');
      }

      return value;
    }
    if (value !== null && typeof value !== 'boolean') {
      throw invalid(path, 'Not a JSON value');
    }

    return value;
  }

  count(path) {
    this.nodes++;
    if (this.nodes > this.limits.maxNodes) {
      throw new TransformError(
        ERROR_CODES.LIMIT_EXCEEDED,
        path,
        `The expression has more than ${this.limits.maxNodes} nodes`,
      );
    }
  }
}

/**
 * The type a node is known to have before evaluation.
 */
function knownType(node) {
  switch (node.kind) {
    case NODE_KINDS.LITERAL:
      return typeOf(node.value);
    case NODE_KINDS.CALL:
      return node.value.returns;
    case NODE_KINDS.LIST:
    case NODE_KINDS.OBJECT:
      return Object.keys(node.children).length === 0
        ? 'list|object'
        : node.kind;
  }

  return 'any';
}

/**
 * Validate a decoded JSON expression tree, as Gaia's `ExpressionValidator`:
 * - a string, boolean, null or integer (within ±2^53) is a literal; a number
 *   with a fraction must be written `{"decimal": "12.50"}`;
 * - `{"field": "a.b"}` is a field reference;
 * - `{"<function>": [arguments]}` is a call of a catalog function with an
 *   argument count and argument types its signature allows;
 * - a JSON array is a list of expressions; an object with no key or several
 *   keys is an object whose values are expressions, and `{"object": {...}}`
 *   writes any object;
 * - the tree has at most `maxNodes` nodes.
 *
 * @method validate
 * @param {*} expression The decoded JSON tree
 * @param {Number} catalogVersion The catalog version it was written against
 * @param {Object} [options] `{ catalog, limits }`; the full catalog, and limits as overrides of the defaults
 * @return {Object} The validated tree, for `evaluate`
 * @throws {TransformError}
 */
export default function validate(
  expression,
  catalogVersion,
  { catalog = defaultCatalog, limits } = {},
) {
  if (!catalog.knows(catalogVersion)) {
    throw new TransformError(
      ERROR_CODES.UNKNOWN_CATALOG_VERSION,
      '',
      `Catalog version ${catalogVersion} is not known to this library`,
    );
  }

  return new ExpressionValidator(catalog, transformLimits(limits)).node(
    expression,
    '',
  );
}
