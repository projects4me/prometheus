/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { fromEpochMs, toEpochMs } from 'prometheus/utils/transform/calendar';
import DateFormat, {
  DateFormatError,
  DateTextError,
} from 'prometheus/utils/transform/date-format';

// The cases of Gaia's DateFormatTest, so both libraries are held to the same pattern rules
const INSTANT = toEpochMs({
  year: 2024,
  month: 2,
  day: 29,
  hour: 7,
  minute: 5,
  second: 9,
  millisecond: 42,
});

const FORMATS = {
  'every token': [
    'yyyy-MM-dd HH:mm:ss.SSS XXX',
    0,
    '2024-02-29 07:05:09.042 Z',
  ],
  names: ['EEE dd MMM yyyy', 0, 'Thu 29 Feb 2024'],
  'positive offset': ['XXX', 19800, '+05:30'],
  'negative offset': ['XXX', -14400, '-04:00'],
  'quoted letters': ["yyyy'T'HH 'at' mm", 0, '2024T07 at 05'],
  'escaped quote outside quotes': ["HH''mm", 0, "07'05"],
  'escaped quote inside quotes': ["'it''s' yyyy", 0, "it's 2024"],
  'punctuation is literal': ['dd/MM/yyyy, HH.mm', 0, '29/02/2024, 07.05'],
  'non-ASCII text is literal': ['dd.MM — HH', 0, '29.02 — 07'],
  'empty pattern': ['', 0, ''],
};

const INVALID_PATTERNS = {
  'no tokens': 'today',
  'two-letter year': 'yy',
  'upper-case week year': 'YYYY',
  'single M': 'M/d/yyyy',
  'full month name': 'MMMM',
  '12-hour clock': 'hh:mm',
  'am/pm marker': 'HH a',
  'unquoted T': 'yyyy-MM-ddTHH',
  'offset without colon': 'XX',
  'unclosed quote': "yyyy 'at",
};

const UNPARSEABLE_PATTERNS = {
  'no year': 'dd/MM',
  'no month': 'yyyy-dd',
  'no day': 'yyyy-MM',
  'month twice': 'yyyy-MM-dd MMM',
  'year twice': 'yyyy-MM-dd yyyy',
};

const INVALID_TEXTS = {
  'too few digits': ['yyyy-MM-dd', '2025-3-05'],
  'sign in a number': ['yyyy-MM-dd', '2025-+3-05'],
  'trailing text': ['yyyy-MM-dd', '2025-03-05 '],
  'missing text': ['yyyy-MM-dd HH', '2025-03-05'],
  'wrong literal': ['yyyy-MM-dd', '2025/03/05'],
  'month 13': ['yyyy-MM-dd', '2025-13-05'],
  'day 0': ['yyyy-MM-dd', '2025-03-00'],
  '30 February': ['yyyy-MM-dd', '2024-02-30'],
  '29 February outside a leap year': ['yyyy-MM-dd', '1900-02-29'],
  'year 0': ['yyyy-MM-dd', '0000-01-01'],
  'hour 24': ['yyyy-MM-dd HH', '2025-03-05 24'],
  'minute 60': ['yyyy-MM-dd HH:mm', '2025-03-05 10:60'],
  'lower-case month name': ['dd MMM yyyy', '05 mar 2025'],
  'full month name': ['dd MMM yyyy', '05 March 2025'],
  'wrong weekday': ['EEE dd MMM yyyy', 'Mon 05 Mar 2025'],
  'lower-case z': ['yyyy-MM-dd XXX', '2025-03-05 z'],
  'offset hour 24': ['yyyy-MM-dd XXX', '2025-03-05 +24:00'],
  'offset without colon': ['yyyy-MM-dd XXX', '2025-03-05 +0530'],
  'non-ASCII digits': ['yyyy-MM-dd', '٢٠٢٥-03-05'],
};

module('Unit | Utility | transform | date-format', function () {
  for (let [name, [pattern, offset, expected]] of Object.entries(FORMATS)) {
    test(`formats: ${name}`, function (assert) {
      assert.strictEqual(
        DateFormat.compile(pattern).format(fromEpochMs(INSTANT), offset),
        expected,
      );
    });
  }

  for (let [name, pattern] of Object.entries(INVALID_PATTERNS)) {
    test(`refuses the pattern: ${name}`, function (assert) {
      assert.throws(() => DateFormat.compile(pattern), DateFormatError);
    });
  }

  for (let [name, pattern] of Object.entries(UNPARSEABLE_PATTERNS)) {
    test(`a parse format needs each date part once: ${name}`, function (assert) {
      assert.ok(DateFormat.compile(pattern), 'it formats');
      assert.throws(() => DateFormat.forParsing(pattern), DateFormatError);
    });
  }

  test('parses every token', function (assert) {
    let fields = DateFormat.forParsing(
      "EEE, dd MMM yyyy 'at' HH:mm:ss.SSS XXX",
    ).parse('Thu, 29 Feb 2024 at 07:05:09.042 -03:30');

    assert.deepEqual(fields, {
      year: 2024,
      month: 2,
      day: 29,
      hour: 7,
      minute: 5,
      second: 9,
      millisecond: 42,
      offset: -12600,
    });
  });

  test('parse defaults the time and has no offset without XXX', function (assert) {
    assert.deepEqual(DateFormat.forParsing('dd.MM.yyyy').parse('05.03.2025'), {
      year: 2025,
      month: 3,
      day: 5,
      hour: 0,
      minute: 0,
      second: 0,
      millisecond: 0,
      offset: null,
    });
  });

  for (let [name, [pattern, text]] of Object.entries(INVALID_TEXTS)) {
    test(`refuses text that does not match: ${name}`, function (assert) {
      assert.throws(
        () => DateFormat.forParsing(pattern).parse(text),
        DateTextError,
      );
    });
  }

  test('parses what it formats', function (assert) {
    let format = DateFormat.forParsing("EEE dd MMM yyyy 'T' HH:mm:ss.SSSXXX");
    let fields = fromEpochMs(
      toEpochMs({
        year: 1999,
        month: 12,
        day: 31,
        hour: 23,
        minute: 59,
        second: 59,
        millisecond: 999,
      }),
    );

    let parsed = format.parse(format.format(fields, 3600));

    assert.strictEqual(parsed.offset, 3600);
    assert.deepEqual(
      [
        parsed.year,
        parsed.month,
        parsed.day,
        parsed.hour,
        parsed.minute,
        parsed.second,
        parsed.millisecond,
      ],
      [1999, 12, 31, 23, 59, 59, 999],
    );
  });
});
