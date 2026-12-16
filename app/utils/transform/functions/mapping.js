/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { ERROR_CODES } from 'prometheus/utils/transform/errors';
import FunctionDefinition, {
  NULL_HANDLE,
  NULL_PROPAGATE,
} from 'prometheus/utils/transform/function-definition';
import { Decimal, setOwn } from 'prometheus/utils/transform/types';

/**
 * The Mapping group (Transform doc §4), as Gaia's `MappingFunctions`:
 * valueMap, default, pick, omit and merge.
 *
 * @class MappingFunctions
 */

const hasOwn = (object, key) =>
  Object.prototype.hasOwnProperty.call(object, key);

// valueMap(value, table, default?): the table's entry for the value's text, else the default
function valueMap(call) {
  let fallback = call.count() > 2 ? call.value(2) : null;
  let value = call.value(0);
  let table = call.value(1);
  if (value === null || table === null) {
    return fallback;
  }
  let key;
  if (typeof value === 'boolean') {
    key = value ? 'true' : 'false';
  } else if (value instanceof Decimal) {
    key = value.digits;
  } else if (typeof value === 'string' || Number.isInteger(value)) {
    key = String(value);
  } else {
    throw call.error(
      ERROR_CODES.TYPE_MISMATCH,
      'valueMap looks up a string, number or boolean',
      0,
    );
  }

  return hasOwn(table, key) ? table[key] : fallback;
}

// pick(object, keys...) keeps only those keys, omit(object, keys...) drops them
function keep(call, wanted) {
  let object = call.value(0);
  call.charge(Object.keys(object).length);
  let keys = call.values().slice(1).map(String);
  let result = {};
  for (let key of Object.keys(object)) {
    if (keys.includes(key) === wanted) {
      setOwn(result, key, object[key]);
    }
  }

  return result;
}

// merge(objects...): shallow, a later object wins; nulls are skipped
function merge(call) {
  let result = {};
  for (let object of call.values()) {
    call.charge(Object.keys(object ?? {}).length);
    for (let key of Object.keys(object ?? {})) {
      setOwn(result, key, object[key]);
    }
  }

  return result;
}

export default Object.freeze({
  name: 'mapping',
  definitions: Object.freeze([
    new FunctionDefinition({
      name: 'valueMap',
      params: ['any', 'object', 'any'],
      returns: 'any',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: valueMap,
      minArgs: 2,
    }),
    new FunctionDefinition({
      name: 'default',
      params: ['any', 'any'],
      returns: 'any',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: (call) => call.value(0) ?? call.value(1),
    }),
    new FunctionDefinition({
      name: 'pick',
      params: ['object', 'string'],
      returns: 'object',
      nullBehaviour: NULL_PROPAGATE,
      weight: 1,
      implementation: (call) => keep(call, true),
      variadic: true,
      minArgs: 1,
    }),
    new FunctionDefinition({
      name: 'omit',
      params: ['object', 'string'],
      returns: 'object',
      nullBehaviour: NULL_PROPAGATE,
      weight: 1,
      implementation: (call) => keep(call, false),
      variadic: true,
      minArgs: 1,
    }),
    new FunctionDefinition({
      name: 'merge',
      params: ['object'],
      returns: 'object',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: merge,
      variadic: true,
      minArgs: 1,
    }),
  ]),
});
