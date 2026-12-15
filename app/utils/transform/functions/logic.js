/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import FunctionDefinition, {
  NULL_HANDLE,
  NULL_PROPAGATE,
} from 'prometheus/utils/transform/function-definition';
import { isEmptyCollection } from 'prometheus/utils/transform/types';

/**
 * The Logic group (Transform doc §4), as Gaia's `LogicFunctions`: if, and, or,
 * not, coalesce, isNull and isEmpty.
 * - `if`, `and`, `or` and `coalesce` are lazy: only the arguments they need are
 *   evaluated, in order. A null condition gives null from `if`.
 * - `and` is false at the first false and `or` is true at the first true; with
 *   no such argument, a null argument makes the result null (three-valued logic).
 * - `isEmpty` is true for null, '', an empty list and an empty object; 0 and
 *   false are not empty.
 *
 * @class LogicFunctions
 */
function choose(call) {
  let condition = call.value(0);
  if (condition === null) {
    return null;
  }

  return call.value(condition ? 1 : 2);
}

function all(call, decisive) {
  let unknown = false;
  for (let index = 0; index < call.count(); index++) {
    let value = call.value(index);
    if (value === null) {
      unknown = true;
    } else if (value === decisive) {
      return decisive;
    }
  }

  return unknown ? null : !decisive;
}

function firstNotNull(call) {
  for (let index = 0; index < call.count(); index++) {
    let value = call.value(index);
    if (value !== null) {
      return value;
    }
  }

  return null;
}

export default Object.freeze({
  name: 'logic',
  definitions: Object.freeze([
    new FunctionDefinition({
      name: 'if',
      params: ['boolean', 'any', 'any'],
      returns: 'any',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: choose,
      lazy: true,
    }),
    new FunctionDefinition({
      name: 'and',
      params: ['boolean', 'boolean'],
      returns: 'boolean',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: (call) => all(call, false),
      variadic: true,
      minArgs: 2,
      lazy: true,
    }),
    new FunctionDefinition({
      name: 'or',
      params: ['boolean', 'boolean'],
      returns: 'boolean',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: (call) => all(call, true),
      variadic: true,
      minArgs: 2,
      lazy: true,
    }),
    new FunctionDefinition({
      name: 'not',
      params: ['boolean'],
      returns: 'boolean',
      nullBehaviour: NULL_PROPAGATE,
      weight: 1,
      implementation: (call) => !call.value(0),
    }),
    new FunctionDefinition({
      name: 'coalesce',
      params: ['any'],
      returns: 'any',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: firstNotNull,
      variadic: true,
      minArgs: 1,
      lazy: true,
    }),
    new FunctionDefinition({
      name: 'isNull',
      params: ['any'],
      returns: 'boolean',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: (call) => call.value(0) === null,
    }),
    new FunctionDefinition({
      name: 'isEmpty',
      params: ['any'],
      returns: 'boolean',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: (call) => {
        let value = call.value(0);

        return value === null || value === '' || isEmptyCollection(value);
      },
    }),
  ]),
});
