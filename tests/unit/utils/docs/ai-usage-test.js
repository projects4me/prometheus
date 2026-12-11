import { module, test } from 'qunit';
import { filterKind, summarise, byDoc, byDay } from 'prometheus/utils/docs/ai-usage';

const row = (attrs) => ({
  docId: '1', day: '2026-12-01', runKind: 'asked', runs: 0, accepted: 0, edited: 0, rejected: 0, expired: 0,
  optOuts: 0, optedOutNow: 0, ...attrs,
});

const rows = [
  row({ docId: '1', day: '2026-12-01', runKind: 'asked', runs: 2, accepted: 3, edited: 1, rejected: 1, expired: 0 }),
  row({ docId: '1', day: '2026-12-01', runKind: 'proactive', runs: 1, accepted: 0, rejected: 2, expired: 1, optOuts: 1, optedOutNow: 1 }),
  row({ docId: '1', day: '2026-12-02', runKind: 'asked', runs: 4, accepted: 1, edited: 1, optedOutNow: 1 }),
  row({ docId: '2', day: '2026-12-02', runKind: 'asked', runs: 3, accepted: 2, optedOutNow: 0 }),
];

module('Unit | Utility | docs/ai-usage', function () {
  test('totals match the hand-summed rows', function (assert) {
    let summary = summarise(rows);
    assert.strictEqual(summary.runs, 10);
    assert.strictEqual(summary.accepted, 8);
    assert.strictEqual(summary.edited, 2);
    assert.strictEqual(summary.rejected, 3);
    assert.strictEqual(summary.expired, 1);
    assert.strictEqual(summary.decided, 12);
    assert.strictEqual(summary.acceptance, 8 / 12);
    assert.strictEqual(summary.editedShare, 2 / 8);
    assert.strictEqual(summary.optOuts, 1);
  });

  test('acceptance and editedShare are null with no decisions', function (assert) {
    let summary = summarise([row({ runs: 3 })]);
    assert.strictEqual(summary.decided, 0);
    assert.strictEqual(summary.acceptance, null);
    assert.strictEqual(summary.editedShare, null);
    assert.strictEqual(summarise([]).acceptance, null);
  });

  test('optedOutNow is not multiplied by the days or rows', function (assert) {
    // doc 1 is opted out on three rows over two days, doc 2 is not
    assert.strictEqual(summarise(rows).optedOutNow, 1);
    assert.strictEqual(summarise(filterKind(rows, 'asked')).optedOutNow, 1);
  });

  test('the kind filter drops opt-outs from asked', function (assert) {
    assert.strictEqual(summarise(filterKind(rows, 'asked')).optOuts, 0);
    assert.strictEqual(summarise(filterKind(rows, 'proactive')).optOuts, 1);
    assert.strictEqual(filterKind(rows, 'all').length, 4);
  });

  test('byDoc and byDay return sorted groups with summaries', function (assert) {
    let docs = byDoc([...rows].reverse());
    assert.deepEqual(docs.map((g) => g.docId), ['1', '2']);
    assert.strictEqual(docs[0].summary.runs, 7);
    let days = byDay([...rows].reverse());
    assert.deepEqual(days.map((g) => g.day), ['2026-12-01', '2026-12-02']);
    assert.strictEqual(days[1].summary.runs, 7);
  });
});
