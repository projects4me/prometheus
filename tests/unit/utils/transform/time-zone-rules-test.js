/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { toEpochMs } from 'prometheus/utils/transform/calendar';
import TimeZoneRules from 'prometheus/utils/transform/time-zone-rules';

module('Unit | Utility | transform | time-zone-rules', function () {
  test('accepts names spelled exactly as in the tz database', function (assert) {
    for (let name of [
      'UTC',
      'Etc/UTC',
      'Europe/Berlin',
      'Asia/Kolkata',
      'Asia/Calcutta',
      'US/Pacific',
      'America/Port-au-Prince',
      'Etc/GMT+5',
    ]) {
      assert.notStrictEqual(TimeZoneRules.named(name), null, name);
    }
  });

  test('refuses names Intl would accept in another case or form', function (assert) {
    for (let name of [
      'utc',
      'etc/utc',
      'ETC/UTC',
      'europe/berlin',
      'us/Pacific',
      'US/pacific',
      'asia/kolkata',
      'EST',
      'EST5EDT',
      '+05:00',
      'Mars/Olympus_Mons',
      '',
    ]) {
      assert.strictEqual(TimeZoneRules.named(name), null, name);
    }
  });

  test('reads offsets in whole minutes', function (assert) {
    let berlin = TimeZoneRules.named('Europe/Berlin');
    let winter = toEpochMs({ year: 2025, month: 1, day: 15 });
    let summer = toEpochMs({ year: 2025, month: 7, day: 15 });

    assert.strictEqual(berlin.offsetAt(winter), 3600);
    assert.strictEqual(berlin.offsetAt(summer), 7200);
    assert.strictEqual(TimeZoneRules.named('Asia/Kathmandu').offsetAt(winter), 20700);
  });

  test('moves a DST gap forward and takes the earlier instant of an overlap', function (assert) {
    let berlin = TimeZoneRules.named('Europe/Berlin');
    // 2025-03-30 02:30 does not exist in Berlin; 2025-10-26 02:30 exists twice
    let gap = { year: 2025, month: 3, day: 30, hour: 2, minute: 30 };
    let overlap = { year: 2025, month: 10, day: 26, hour: 2, minute: 30 };

    assert.strictEqual(
      berlin.instant(gap),
      toEpochMs({ year: 2025, month: 3, day: 30, hour: 1, minute: 30 }),
      'gap moves forward by its length (03:30 CEST)',
    );
    assert.strictEqual(berlin.instant(gap, true), null, 'gap refused on request');
    assert.strictEqual(
      berlin.instant(overlap),
      toEpochMs({ year: 2025, month: 10, day: 26, hour: 0, minute: 30 }),
      'overlap takes the earlier instant (02:30 CEST)',
    );
  });
});
