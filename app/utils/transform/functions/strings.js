/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { ERROR_CODES } from 'prometheus/utils/transform/errors';
import FunctionDefinition, {
  NULL_HANDLE,
  NULL_PROPAGATE,
} from 'prometheus/utils/transform/function-definition';
import { Decimal } from 'prometheus/utils/transform/types';

/**
 * The String group (Transform doc §4, §6), as Gaia's `StringFunctions`.
 * Lengths and positions are Unicode code points (`Array.from`, never UTF-16
 * units); case mapping is `toUpperCase`/`toLowerCase`, which are
 * locale-independent; there are no regular expressions in the language.
 * - concat(string|number...): null arguments are skipped, numbers are written as digits.
 * - trim: removes ECMAScript white space and line terminators, what `String.trim` removes.
 * - substring(text, start, length?): start and length are code points, not negative.
 * - replace: literal, every occurrence; an empty search changes nothing.
 * - split: an empty separator splits into code points.
 * - join(list, separator): items are strings or numbers; null items are empty.
 * - startsWith, endsWith, contains: an empty needle is always found.
 * - padStart(text, length, pad = " "): the pad repeats and is cut in code points.
 * - truncate(text, length, suffix = ""): longer text keeps length minus the
 *   suffix's length code points, then the suffix.
 * - slugify: ASCII letters lower-cased, digits kept, every other run one `-`,
 *   no `-` at either end.
 *
 * @class StringFunctions
 */
const encoder = new TextEncoder();

function bytes(value) {
  return encoder.encode(value).length;
}

function points(value) {
  return Array.from(value);
}

/**
 * A string or number as text; null as the empty string.
 */
function text(value) {
  if (value === null) {
    return '';
  }

  return value instanceof Decimal ? value.digits : String(value);
}

function notNegative(call, index) {
  let value = call.value(index);
  if (value < 0) {
    throw call.error(
      ERROR_CODES.INVALID_ARGUMENT,
      'The value must not be negative',
      index,
    );
  }

  return value;
}

/**
 * Refuse a result before building it when it would pass the output limit.
 */
function checkBytes(call, size) {
  let max = call.limits().maxOutputBytes;
  if (size > max) {
    throw call.error(
      ERROR_CODES.LIMIT_EXCEEDED,
      `The string is longer than ${max} bytes`,
    );
  }
}

function occurrences(haystack, needle) {
  return haystack.split(needle).length - 1;
}

function concat(call) {
  return call.values().map(text).join('');
}

function substring(call) {
  let start = notNegative(call, 1);
  let length = call.count() > 2 ? notNegative(call, 2) : null;
  let all = points(call.value(0));

  return all
    .slice(start, length === null ? undefined : start + length)
    .join('');
}

function replace(call) {
  let [subject, search, replacement] = call.values();
  if (search === '') {
    return subject;
  }
  checkBytes(
    call,
    bytes(subject) +
      occurrences(subject, search) * (bytes(replacement) - bytes(search)),
  );

  return subject.split(search).join(replacement);
}

function split(call) {
  let [subject, separator] = call.values();
  let pieces =
    separator === ''
      ? points(subject).length
      : occurrences(subject, separator) + 1;
  let max = call.limits().maxListLength;
  if (pieces > max) {
    throw call.error(
      ERROR_CODES.LIMIT_EXCEEDED,
      `The list has more than ${max} items`,
    );
  }
  call.charge(pieces);

  return separator === '' ? points(subject) : subject.split(separator);
}

function join(call) {
  let [items, separator] = call.values();
  let texts = [];
  let size = 0;
  items.forEach((item, index) => {
    if (
      item !== null &&
      typeof item !== 'string' &&
      !Number.isInteger(item) &&
      !(item instanceof Decimal)
    ) {
      throw call.error(
        ERROR_CODES.TYPE_MISMATCH,
        `Item ${index + 1} of the list is not a string or number`,
        0,
      );
    }
    texts.push(text(item));
    size += bytes(texts[index]) + (index > 0 ? bytes(separator) : 0);
    checkBytes(call, size);
  });
  call.charge(texts.length);

  return texts.join(separator);
}

function padStart(call) {
  let subject = call.value(0);
  let target = notNegative(call, 1);
  let pad = call.count() > 2 ? call.value(2) : ' ';
  let missing = target - points(subject).length;
  if (missing <= 0 || pad === '') {
    return subject;
  }
  let padPoints = points(pad);
  checkBytes(
    call,
    bytes(subject) +
      Math.floor(missing / padPoints.length) * bytes(pad) +
      bytes(pad),
  );
  let repeated = pad.repeat(Math.floor(missing / padPoints.length) + 1);

  return points(repeated).slice(0, missing).join('') + subject;
}

function truncate(call) {
  let subject = call.value(0);
  let length = notNegative(call, 1);
  let suffix = call.count() > 2 ? call.value(2) : '';
  let all = points(subject);
  if (all.length <= length) {
    return subject;
  }
  let kept = Math.max(0, length - points(suffix).length);

  return all.slice(0, kept).join('') + suffix;
}

function slugify(call) {
  let ascii = call.value(0).replace(/[A-Z]/g, (letter) => letter.toLowerCase());

  return ascii.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function define(
  name,
  params,
  returns,
  implementation,
  weight = 1,
  minArgs = null,
) {
  return new FunctionDefinition({
    name,
    params,
    returns,
    nullBehaviour: NULL_PROPAGATE,
    weight,
    implementation,
    minArgs,
  });
}

export default Object.freeze({
  name: 'strings',
  definitions: Object.freeze([
    new FunctionDefinition({
      name: 'concat',
      params: ['string|number'],
      returns: 'string',
      nullBehaviour: NULL_HANDLE,
      weight: 1,
      implementation: concat,
      variadic: true,
      minArgs: 1,
    }),
    define('upper', ['string'], 'string', (call) =>
      call.value(0).toUpperCase(),
    ),
    define('lower', ['string'], 'string', (call) =>
      call.value(0).toLowerCase(),
    ),
    define('trim', ['string'], 'string', (call) => call.value(0).trim()),
    define(
      'substring',
      ['string', 'integer', 'integer'],
      'string',
      substring,
      1,
      2,
    ),
    define(
      'length',
      ['string'],
      'integer',
      (call) => points(call.value(0)).length,
    ),
    define('replace', ['string', 'string', 'string'], 'string', replace, 2),
    define('split', ['string', 'string'], 'list', split, 2),
    define('join', ['list', 'string'], 'string', join, 2),
    define('startsWith', ['string', 'string'], 'boolean', (call) =>
      call.value(0).startsWith(call.value(1)),
    ),
    define('endsWith', ['string', 'string'], 'boolean', (call) =>
      call.value(0).endsWith(call.value(1)),
    ),
    define('contains', ['string', 'string'], 'boolean', (call) =>
      call.value(0).includes(call.value(1)),
    ),
    define(
      'padStart',
      ['string', 'integer', 'string'],
      'string',
      padStart,
      1,
      2,
    ),
    define(
      'truncate',
      ['string', 'integer', 'string'],
      'string',
      truncate,
      1,
      2,
    ),
    define('slugify', ['string'], 'string', slugify),
  ]),
});
