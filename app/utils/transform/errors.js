/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The error codes the transform language uses, the same as Gaia's
 * `TransformError` constants (Transform D-003). A function may fail with its
 * own code too, e.g. `division_by_zero`.
 *
 * @property ERROR_CODES
 * @type {Object}
 * @for TransformError
 */
export const ERROR_CODES = Object.freeze({
  INVALID_EXPRESSION: 'invalid_expression',
  UNKNOWN_FUNCTION: 'unknown_function',
  ARITY_MISMATCH: 'arity_mismatch',
  TYPE_MISMATCH: 'type_mismatch',
  INVALID_ARGUMENT: 'invalid_argument',
  LIMIT_EXCEEDED: 'limit_exceeded',
  UNKNOWN_CATALOG_VERSION: 'unknown_catalog_version',
});

/**
 * Why an expression was refused or failed to evaluate (Transform D-003): a code
 * and the JSON path to the failing node, for example `concat[1].field`. The
 * path is empty for the expression as a whole.
 *
 * @class TransformError
 * @extends Error
 * @constructor
 * @param {String} code One of ERROR_CODES, or a function's own code
 * @param {String} path The JSON path to the failing node; empty for the whole expression
 * @param {String} message What went wrong, for the editor's preview
 */
export class TransformError extends Error {
  constructor(code, path, message) {
    super(message);
    this.name = 'TransformError';

    /**
     * @property code
     * @type {String}
     */
    this.code = code;

    /**
     * @property path
     * @type {String}
     */
    this.path = path;
  }

  /**
   * The error as the conformance fixtures write it.
   *
   * @method toJSON
   * @return {Object} `{ code, path }`
   */
  toJSON() {
    return { code: this.code, path: this.path };
  }
}
