/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { CATALOG_VERSION, catalog as defaultCatalog } from 'prometheus/utils/transform/catalog';
import { TransformError } from 'prometheus/utils/transform/errors';
import evaluate from 'prometheus/utils/transform/evaluate';
import { Decimal, isPlainObject } from 'prometheus/utils/transform/types';

/**
 * The editor's preview of an expression tree (Transform doc §5): the tree evaluated against a sample the person
 * edits. It is the library's own evaluation; Gaia's dry run is the authoritative result.
 *
 * @class Preview
 */

/**
 * A sample object with every field path present and empty: `issue.name` gives `{"issue": {"name": ""}}`.
 *
 * @method sampleFor
 * @param {String[]} fields The field paths
 * @return {Object}
 */
export function sampleFor(fields = []) {
  let sample = {};
  for (let path of fields) {
    let names = String(path).split('.');
    let holder = sample;
    names.forEach((name, index) => {
      if (index === names.length - 1) {
        holder[name] ??= '';
      } else if (!isPlainObject(holder[name])) {
        holder[name] = {};
      }
      holder = holder[name];
    });
  }

  return sample;
}

/**
 * Reads the sample text: a JSON object.
 *
 * @method parseSample
 * @param {String} text
 * @return {Object} `{ ok: true, value }` or `{ ok: false }`
 */
export function parseSample(text) {
  try {
    let value = JSON.parse(text);

    return isPlainObject(value) ? { ok: true, value } : { ok: false };
  } catch {
    return { ok: false };
  }
}

/**
 * The type of a result as the preview names it.
 *
 * @method typeOf
 * @param {*} value
 * @return {String} string, integer, decimal, boolean, null, list or object
 */
export function typeOf(value) {
  if (value === null) {
    return 'null';
  }
  if (Array.isArray(value)) {
    return 'list';
  }
  if (typeof value === 'number') {
    return Number.isInteger(value) ? 'integer' : 'decimal';
  }
  if (value instanceof Decimal) {
    return 'decimal';
  }
  if (typeof value === 'object') {
    return 'object';
  }

  return typeof value;
}

/**
 * Evaluates the tree against the sample.
 *
 * @method preview
 * @param {*} tree
 * @param {Object} sample The context's roots; `now` is added when the sample has none
 * @param {TransformCatalog} [catalog]
 * @param {Date} [now]
 * @return {Object} `{ ok: true, value, type, text }` or `{ ok: false, code, path, message }`
 */
export default function preview(tree, sample, catalog = defaultCatalog, now = new Date()) {
  let context = { now: now.toISOString(), ...sample };
  try {
    let value = evaluate(tree, context, CATALOG_VERSION, { catalog });
    let text = JSON.stringify(value, null, 2);

    return { ok: true, value, type: typeOf(value), text: text ?? String(value) };
  } catch (error) {
    if (!(error instanceof TransformError)) {
      throw error;
    }

    return { ok: false, code: error.code, path: error.path, message: error.message };
  }
}
