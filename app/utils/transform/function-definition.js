/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { isValidType } from 'prometheus/utils/transform/types';

/**
 * Any null argument gives null without calling the function.
 *
 * @property NULL_PROPAGATE
 * @type {String}
 */
export const NULL_PROPAGATE = 'propagate';

/**
 * The function receives null arguments and decides.
 *
 * @property NULL_HANDLE
 * @type {String}
 */
export const NULL_HANDLE = 'handle';

/**
 * Keys that are expression forms, so no function may take them as a name.
 *
 * @property RESERVED_NAMES
 * @type {String[]}
 */
export const RESERVED_NAMES = Object.freeze(['field', 'decimal', 'object']);

const NAME_PATTERN = /^[a-z][A-Za-z0-9]*$/;

/**
 * One catalog function (Transform doc §4, Transform D-004), as Gaia's
 * `FunctionDefinition`: its name, typed signature, null behaviour, laziness,
 * cost weight and implementation `(call: FunctionCall) => value`.
 * - `params`: one type per parameter; with `variadic` the last one repeats and
 *   `minArgs` makes trailing parameters optional.
 * - `nullBehaviour` `propagate`: any null argument makes the result null and
 *   the implementation is not called; `handle`: the implementation gets the nulls.
 * - `lazy`: the implementation evaluates the arguments it needs.
 *
 * @class FunctionDefinition
 * @constructor
 * @param {Object} definition `{ name, params, returns, nullBehaviour, weight, implementation, variadic, minArgs, lazy }`
 */
export default class FunctionDefinition {
  constructor({
    name,
    params,
    returns,
    nullBehaviour,
    weight,
    implementation,
    variadic = false,
    minArgs = null,
    lazy = false,
  }) {
    this.name = name;
    this.params = Object.freeze([...params]);
    this.returns = returns;
    this.nullBehaviour = nullBehaviour;
    this.weight = weight;
    this.implementation = implementation;
    this.variadic = variadic;
    this.minArgs = minArgs ?? this.params.length;
    this.lazy = lazy;
    this.check();
    Object.freeze(this);
  }

  /**
   * @property maxArgs
   * @type {Number|null} The most arguments; null when variadic
   */
  get maxArgs() {
    return this.variadic ? null : this.params.length;
  }

  /**
   * @property propagatesNull
   * @type {Boolean}
   */
  get propagatesNull() {
    return this.nullBehaviour === NULL_PROPAGATE;
  }

  /**
   * @method acceptsCount
   * @param {Number} count
   * @return {Boolean} Whether a call may have this many arguments
   */
  acceptsCount(count) {
    let max = this.maxArgs;

    return count >= this.minArgs && (max === null || count <= max);
  }

  /**
   * @method paramType
   * @param {Number} index An argument index the function accepts
   * @return {String} The type that argument must have
   */
  paramType(index) {
    return this.params[Math.min(index, this.params.length - 1)] ?? 'any';
  }

  /**
   * @method invoke
   * @param {FunctionCall} call
   * @return {*}
   */
  invoke(call) {
    return this.implementation(call);
  }

  /**
   * The definition as the catalog files write it (everything but the implementation).
   *
   * @method describe
   * @return {Object}
   */
  describe() {
    return {
      name: this.name,
      params: [...this.params],
      variadic: this.variadic,
      minArgs: this.minArgs,
      returns: this.returns,
      nullBehaviour: this.nullBehaviour,
      lazy: this.lazy,
      weight: this.weight,
    };
  }

  check() {
    let problem = null;
    if (!NAME_PATTERN.test(this.name) || RESERVED_NAMES.includes(this.name)) {
      problem = 'an invalid or reserved name';
    } else if (!this.params.every(isValidType)) {
      problem = 'an unknown parameter type';
    } else if (!isValidType(this.returns)) {
      problem = 'an unknown return type';
    } else if (![NULL_PROPAGATE, NULL_HANDLE].includes(this.nullBehaviour)) {
      problem = 'an unknown null behaviour';
    } else if (!Number.isInteger(this.weight) || this.weight < 1) {
      problem = 'a weight below 1';
    } else if (
      this.minArgs < 0 ||
      this.minArgs > this.params.length ||
      (this.variadic && this.params.length === 0)
    ) {
      problem = 'an invalid argument count';
    } else if (typeof this.implementation !== 'function') {
      problem = 'no implementation';
    }
    if (problem !== null) {
      throw new Error(`Transform function "${this.name}" has ${problem}`);
    }
  }
}
