/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import {
  add,
  compare as compareDecimals,
} from 'prometheus/utils/transform/decimal';
import { ERROR_CODES } from 'prometheus/utils/transform/errors';
import FunctionDefinition, {
  NULL_HANDLE,
  NULL_PROPAGATE,
} from 'prometheus/utils/transform/function-definition';
import { compareCodePoints } from 'prometheus/utils/transform/functions/compare';
import {
  Decimal,
  isPlainObject,
  typeOf,
} from 'prometheus/utils/transform/types';

/**
 * The Lists group (Transform doc §4), as Gaia's `ListFunctions`: map, filter,
 * first, last, count, sum, distinct, sort and flatten. Every list is bounded by
 * the list cap, which the evaluator checks on each list a function returns;
 * map and filter evaluate their expression once per item with `item` and
 * `index` added to the context.
 *
 * @class ListFunctions
 */

// map(list, expression): the expression's value for each item
function map(call) {
  let items = call.value(0);
  if (items === null) {
    return null;
  }

  return items.map((item, index) => call.evaluateWith(1, { item, index }));
}

// filter(list, condition): the items whose condition is true; null drops the item
function filter(call) {
  let items = call.value(0);
  if (items === null) {
    return null;
  }
  let kept = [];
  items.forEach((item, index) => {
    let keep = call.evaluateWith(1, { item, index });
    if (keep !== null && typeof keep !== 'boolean') {
      throw call.error(
        ERROR_CODES.TYPE_MISMATCH,
        'The filter condition must be a boolean',
        1,
      );
    }
    if (keep === true) {
      kept.push(item);
    }
  });

  return kept;
}

// sum(list): integers and decimals, nulls skipped; an integer unless one item is a decimal
function sum(call) {
  let items = call.value(0).filter((item) => item !== null);
  call.charge(items.length);
  let total = 0;
  let decimal = null;
  for (let item of items) {
    if (item instanceof Decimal) {
      decimal = new Decimal(add(decimal?.digits ?? String(total), item.digits));
    } else if (Number.isInteger(item)) {
      if (decimal === null) {
        total += item;
      } else {
        decimal = new Decimal(add(decimal.digits, String(item)));
      }
    } else {
      throw call.error(
        ERROR_CODES.TYPE_MISMATCH,
        'sum takes integers and decimals only',
        0,
      );
    }
  }

  return decimal ?? total;
}

// The value with object keys sorted in byte order; an empty object is an empty list, as in PHP
function sorted(value) {
  if (Array.isArray(value)) {
    return value.map(sorted);
  }
  if (!isPlainObject(value)) {
    return value;
  }
  let keys = Object.keys(value).sort(compareCodePoints);
  if (keys.length === 0) {
    return [];
  }

  // Tagged, so an object never encodes like a list of [key, value] pairs
  return { $o: keys.map((key) => [key, sorted(value[key])]) };
}

// distinct(list): the first of each set of equal items, equal as canonical JSON
function distinct(call) {
  let items = call.value(0);
  call.charge(items.length);
  let seen = new Set();
  let result = [];
  for (let item of items) {
    let key = JSON.stringify(sorted(item));
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }

  return result;
}

function numberKind(item) {
  return Number.isInteger(item) || item instanceof Decimal
    ? 'number'
    : typeOf(item);
}

function compareItems(left, right) {
  if (typeof left === 'string') {
    return compareCodePoints(left, right);
  }
  if (typeof left === 'boolean') {
    return Number(left) - Number(right);
  }
  if (Number.isInteger(left) && Number.isInteger(right)) {
    return Math.sign(left - right);
  }
  let digits = (number) =>
    number instanceof Decimal ? number.digits : String(number);

  return compareDecimals(digits(left), digits(right));
}

function collation(call) {
  let locale = call.value(1);
  try {
    if (Intl.Collator.supportedLocalesOf([locale]).length > 0) {
      let collator = new Intl.Collator(locale);

      return (left, right) => collator.compare(left, right);
    }
  } catch {
    // An invalid language tag is as unavailable as an unknown one
  }

  throw call.error(
    'unsupported_locale',
    `The locale "${locale}" is not available`,
    1,
  );
}

// sort(list, locale?): ascending and stable; strings in byte order unless a locale is passed; nulls last
function sort(call) {
  let items = call.value(0);
  call.charge(items.length);
  let present = items.filter((item) => item !== null);
  let nulls = new Array(items.length - present.length).fill(null);
  let kinds = [...new Set(present.map(numberKind))];
  if (
    kinds.length > 1 ||
    (kinds.length === 1 && !['number', 'string', 'boolean'].includes(kinds[0]))
  ) {
    throw call.error(
      ERROR_CODES.TYPE_MISMATCH,
      'sort takes strings, numbers or booleans of one kind',
      0,
    );
  }
  let compare = compareItems;
  if (call.count() > 1 && call.value(1) !== null && kinds[0] === 'string') {
    compare = collation(call);
  }

  return [...present.sort(compare), ...nulls];
}

// flatten(list): lists inside the list are spliced in, one level
function flatten(call) {
  let items = call.value(0);
  call.charge(items.length);

  // An empty object is an empty list, as in PHP, so it splices to nothing
  return items.flatMap((item) => {
    if (Array.isArray(item)) {
      return [...item];
    }
    if (isPlainObject(item) && Object.keys(item).length === 0) {
      return [];
    }

    return [item];
  });
}

export default Object.freeze({
  name: 'lists',
  definitions: Object.freeze([
    new FunctionDefinition({
      name: 'map',
      params: ['list', 'any'],
      returns: 'list',
      nullBehaviour: NULL_HANDLE,
      weight: 2,
      implementation: map,
      lazy: true,
    }),
    new FunctionDefinition({
      name: 'filter',
      params: ['list', 'any'],
      returns: 'list',
      nullBehaviour: NULL_HANDLE,
      weight: 2,
      implementation: filter,
      lazy: true,
    }),
    new FunctionDefinition({
      name: 'first',
      params: ['list'],
      returns: 'any',
      nullBehaviour: NULL_PROPAGATE,
      weight: 1,
      implementation: (call) => call.value(0)[0] ?? null,
    }),
    new FunctionDefinition({
      name: 'last',
      params: ['list'],
      returns: 'any',
      nullBehaviour: NULL_PROPAGATE,
      weight: 1,
      implementation: (call) => call.value(0).at(-1) ?? null,
    }),
    new FunctionDefinition({
      name: 'count',
      params: ['list'],
      returns: 'integer',
      nullBehaviour: NULL_PROPAGATE,
      weight: 1,
      implementation: (call) => call.value(0).length,
    }),
    new FunctionDefinition({
      name: 'sum',
      params: ['list'],
      returns: 'number',
      nullBehaviour: NULL_PROPAGATE,
      weight: 2,
      implementation: sum,
    }),
    new FunctionDefinition({
      name: 'distinct',
      params: ['list'],
      returns: 'list',
      nullBehaviour: NULL_PROPAGATE,
      weight: 3,
      implementation: distinct,
    }),
    new FunctionDefinition({
      name: 'sort',
      params: ['list', 'string'],
      returns: 'list',
      nullBehaviour: NULL_PROPAGATE,
      weight: 3,
      implementation: sort,
      minArgs: 1,
    }),
    new FunctionDefinition({
      name: 'flatten',
      params: ['list'],
      returns: 'list',
      nullBehaviour: NULL_PROPAGATE,
      weight: 2,
      implementation: flatten,
    }),
  ]),
});
