/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { catalog as defaultCatalog } from 'prometheus/utils/transform/catalog';
import { readField } from 'prometheus/utils/transform/context';
import { ERROR_CODES, TransformError } from 'prometheus/utils/transform/errors';
import { transformLimits } from 'prometheus/utils/transform/limits';
import {
  Decimal,
  MAX_INTEGER,
  isPlainObject,
  isWellFormed,
  matchesType,
  setOwn,
  typeOf,
} from 'prometheus/utils/transform/types';
import validate, { NODE_KINDS } from 'prometheus/utils/transform/validate';

const encoder = new TextEncoder();

/**
 * @method utf8Length
 * @param {String} value
 * @return {Number} The string's length in UTF-8 bytes
 */
function utf8Length(value) {
  return encoder.encode(value).length;
}

/**
 * What a function's implementation sees of one call (Transform D-004), as
 * Gaia's `FunctionCall`: its arguments, evaluated once on first use and checked
 * against the signature's types, a way to evaluate an argument again with
 * bindings (map, filter), the evaluation time from the context and a way to
 * fail with the call's path.
 *
 * @class FunctionCall
 * @constructor
 * @param {Evaluation} evaluation
 * @param {FunctionDefinition} definition
 * @param {Object} node The call node
 */
export class FunctionCall {
  constructor(evaluation, definition, node) {
    this.evaluation = evaluation;
    this.definition = definition;
    this.node = node;
    this.argumentValues = new Map();
  }

  /**
   * @method count
   * @return {Number} How many arguments the call has
   */
  count() {
    return this.node.children.length;
  }

  /**
   * The value of an argument, evaluated on first use.
   *
   * @method value
   * @param {Number} index
   * @return {*}
   * @throws {TransformError} When it is not of the parameter's type
   */
  value(index) {
    if (!this.argumentValues.has(index)) {
      this.argumentValues.set(
        index,
        this.checked(index, this.evaluation.evaluate(this.argument(index))),
      );
    }

    return this.argumentValues.get(index);
  }

  /**
   * @method values
   * @return {Array} Every argument's value
   * @throws {TransformError}
   */
  values() {
    let values = [];
    for (let index = 0; index < this.count(); index++) {
      values.push(this.value(index));
    }

    return values;
  }

  /**
   * Evaluate an argument again with names added to the context, e.g. map's
   * expression once per item. Every evaluation counts its steps.
   *
   * @method evaluateWith
   * @param {Number} index
   * @param {Object} bindings
   * @return {*}
   */
  evaluateWith(index, bindings) {
    return this.evaluation.evaluateWith(this.argument(index), bindings);
  }

  /**
   * @method now
   * @return {*} The evaluation time from the context's `now`; expressions never read the clock
   */
  now() {
    return this.evaluation.context.now ?? null;
  }

  /**
   * Count extra steps for work beyond evaluating nodes (a sort, a split).
   *
   * @method charge
   * @param {Number} steps
   */
  charge(steps) {
    this.evaluation.charge(steps, this.node.path);
  }

  /**
   * @method limits
   * @return {Object}
   */
  limits() {
    return this.evaluation.limits;
  }

  /**
   * An error at this call, or at one of its arguments.
   *
   * @method error
   * @param {String} code E.g. `division_by_zero`
   * @param {String} message
   * @param {Number} [index] The argument at fault, if one is
   * @return {TransformError}
   */
  error(code, message, index = null) {
    return new TransformError(
      code,
      index === null ? this.node.path : this.argument(index).path,
      message,
    );
  }

  argument(index) {
    let argument = this.node.children[index];
    if (argument === undefined) {
      throw new RangeError(
        `"${this.definition.name}" has no argument ${index}`,
      );
    }

    return argument;
  }

  checked(index, value) {
    let type = this.definition.paramType(index);
    if (!matchesType(value, type)) {
      throw this.error(
        ERROR_CODES.TYPE_MISMATCH,
        `Argument ${index + 1} of "${this.definition.name}" must be ${type}, not ${typeOf(value)}`,
        index,
      );
    }

    return value;
  }
}

/**
 * One evaluation of a validated tree against a context (Transform doc §5), as
 * Gaia's `Evaluation`: it counts every node it evaluates against the step
 * limit and checks each list and string a function returns against the list
 * length and output limits. Bindings a function adds overlay the context while
 * one of its arguments is evaluated.
 *
 * @class Evaluation
 * @constructor
 * @param {Object} context
 * @param {Object} limits
 */
export class Evaluation {
  constructor(context, limits) {
    this.contexts = [context];
    this.limits = limits;
    this.steps = 0;
  }

  /**
   * @property context
   * @type {Object} The context the evaluation was given, without bindings
   */
  get context() {
    return this.contexts[0];
  }

  /**
   * @method evaluate
   * @param {Object} node A validated node
   * @return {*}
   * @throws {TransformError}
   */
  evaluate(node) {
    this.charge(1, node.path);
    switch (node.kind) {
      case NODE_KINDS.LITERAL:
        return node.value;
      case NODE_KINDS.FIELD:
        return readField(
          this.contexts[this.contexts.length - 1],
          node.value,
          node.path,
          this.limits,
        );
      case NODE_KINDS.LIST:
        return node.children.map((child) => this.evaluate(child));
      case NODE_KINDS.OBJECT: {
        let values = {};
        for (let key of Object.keys(node.children)) {
          setOwn(values, key, this.evaluate(node.children[key]));
        }

        return values;
      }
    }

    return this.call(node);
  }

  /**
   * Evaluate a node with names added to the context.
   *
   * @method evaluateWith
   * @param {Object} node
   * @param {Object} bindings Context roots to add or replace
   * @return {*}
   */
  evaluateWith(node, bindings) {
    this.contexts.push({
      ...this.contexts[this.contexts.length - 1],
      ...bindings,
    });
    try {
      return this.evaluate(node);
    } finally {
      this.contexts.pop();
    }
  }

  /**
   * Count steps against the limit.
   *
   * @method charge
   * @param {Number} steps
   * @param {String} path
   * @throws {TransformError}
   */
  charge(steps, path) {
    this.steps += Math.max(0, steps);
    if (this.steps > this.limits.maxSteps) {
      throw new TransformError(
        ERROR_CODES.LIMIT_EXCEEDED,
        path,
        `The evaluation took more than ${this.limits.maxSteps} steps`,
      );
    }
  }

  /**
   * Check a function's result: it must be a language value, and no list or
   * string in it, however deep, may pass the list length or size limits.
   *
   * @method checkSize
   * @param {*} value
   * @param {String} path
   * @throws {TransformError}
   */
  checkSize(value, path) {
    if (Array.isArray(value) || isPlainObject(value)) {
      if (Array.isArray(value) && value.length > this.limits.maxListLength) {
        throw new TransformError(
          ERROR_CODES.LIMIT_EXCEEDED,
          path,
          `The list has more than ${this.limits.maxListLength} items`,
        );
      }
      Object.values(value).forEach((item) => this.checkSize(item, path));

      return;
    }
    if (typeof value === 'string') {
      if (utf8Length(value) > this.limits.maxOutputBytes) {
        throw new TransformError(
          ERROR_CODES.LIMIT_EXCEEDED,
          path,
          `The string is longer than ${this.limits.maxOutputBytes} bytes`,
        );
      }
      if (!isWellFormed(value)) {
        throw new TransformError(
          ERROR_CODES.TYPE_MISMATCH,
          path,
          'The string is not valid UTF-8',
        );
      }

      return;
    }
    if (Number.isInteger(value) && Math.abs(value) > MAX_INTEGER) {
      throw new TransformError(
        ERROR_CODES.TYPE_MISMATCH,
        path,
        'An integer must be within ±2^53',
      );
    }
    if (
      value !== null &&
      typeof value !== 'boolean' &&
      !Number.isInteger(value) &&
      !(value instanceof Decimal)
    ) {
      throw new TransformError(
        ERROR_CODES.TYPE_MISMATCH,
        path,
        'The function returned a value outside the language',
      );
    }
  }

  call(node) {
    let definition = node.value;
    let call = new FunctionCall(this, definition, node);
    if (!definition.lazy) {
      let values = call.values();
      if (definition.propagatesNull && values.includes(null)) {
        return null;
      }
    }
    let result;
    try {
      result = definition.invoke(call);
    } catch (error) {
      // Gaia turns PHP's TypeError and ArithmeticError into a type_mismatch at the call
      if (error instanceof TypeError || error instanceof RangeError) {
        throw new TransformError(
          ERROR_CODES.TYPE_MISMATCH,
          node.path,
          error.message,
        );
      }
      throw error;
    }
    this.checkSize(result, node.path);

    return result;
  }
}

/**
 * Evaluate a transform expression against an input context (Transform doc §2,
 * §5, §7), as Gaia's `Evaluator`: it refuses a catalog version it does not
 * know, validates the tree, evaluates it within the limits and checks the
 * result's size as JSON. The result is a JSON value, with decimals as Decimal
 * (written `{"decimal": ...}` by JSON.stringify).
 *
 * @method evaluate
 * @param {*} expression The decoded JSON tree
 * @param {Object} context The input context (Transform doc §2.1); `now` is one of its roots
 * @param {Number} catalogVersion The catalog version the expression was written against
 * @param {Object} [options] `{ catalog, limits }`; limits are overrides of Gaia's defaults
 * @return {*} The value
 * @throws {TransformError} The code and path of the refusal or failure
 */
export default function evaluate(
  expression,
  context,
  catalogVersion,
  { catalog = defaultCatalog, limits } = {},
) {
  let resolved = transformLimits(limits);
  let node = validate(expression, catalogVersion, {
    catalog,
    limits: resolved,
  });
  let result = new Evaluation(context ?? {}, resolved).evaluate(node);
  if (utf8Length(JSON.stringify(result)) > resolved.maxOutputBytes) {
    throw new TransformError(
      ERROR_CODES.LIMIT_EXCEEDED,
      '',
      `The result is larger than ${resolved.maxOutputBytes} bytes`,
    );
  }

  return result;
}
