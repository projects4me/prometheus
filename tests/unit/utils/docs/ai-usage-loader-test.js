import { module, test } from 'qunit';
import { loadTotals, totalsQuery, PAGE_SIZE } from 'prometheus/utils/docs/ai-usage-loader';

const record = (id) => ({ projectId: '1', docId: '1', day: '2026-12-01', runKind: 'asked', runs: id, extra: 'x' });

module('Unit | Utility | docs/ai-usage-loader', function () {
  test('builds the query with inclusive day bounds and the optional doc', function (assert) {
    assert.strictEqual(
      totalsQuery({ projectId: '1', from: '2026-12-01', to: '2026-12-07' }),
      '((Docassisttotal.projectId : 1) AND (Docassisttotal.day >: 2026-12-01) AND (Docassisttotal.day <: 2026-12-07))',
    );
    assert.strictEqual(
      totalsQuery({ projectId: '1', docId: '9', from: 'a', to: 'b' }),
      '((Docassisttotal.projectId : 1) AND (Docassisttotal.docId : 9) AND (Docassisttotal.day >: a) AND (Docassisttotal.day <: b))',
    );
  });

  test('follows the pages and returns plain objects', async function (assert) {
    let calls = [];
    let pages = [
      Object.assign([record(1), record(2)], { meta: { links: { next: '?page=2' } } }),
      Object.assign([record(3)], { meta: {} }),
    ];
    let store = { query: async (name, options) => { calls.push([name, options]); return pages[calls.length - 1]; } };
    let rows = await loadTotals(store, { projectId: '1', from: '2026-12-01', to: '2026-12-07' });
    assert.deepEqual(rows.map((r) => r.runs), [1, 2, 3]);
    assert.notOk('extra' in rows[0]);
    assert.strictEqual(calls.length, 2);
    assert.strictEqual(calls[0][0], 'docassisttotal');
    assert.strictEqual(calls[0][1].limit, PAGE_SIZE);
    assert.deepEqual(calls.map(([, o]) => o.page), [1, 2]);
    assert.strictEqual(calls[1][1].query, totalsQuery({ projectId: '1', from: '2026-12-01', to: '2026-12-07' }));
  });
});
