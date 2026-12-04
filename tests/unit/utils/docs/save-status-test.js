import { module, test } from 'qunit';
import { deriveSaveStatus } from 'prometheus/utils/docs/save-status';

module('Unit | Utility | docs/save-status', function () {
  test('a connected doc without unsynced changes is saved', function (assert) {
    assert.deepEqual(deriveSaveStatus({ connection: 'connected', unsyncedChanges: 0 }), { state: 'saved', since: null });
  });

  test('unsynced changes read as saving', function (assert) {
    assert.strictEqual(deriveSaveStatus({ connection: 'connected', unsyncedChanges: 3 }).state, 'saving');
  });

  test('a connection that is not open reads as offline, whatever else is true', function (assert) {
    for (let connection of ['connecting', 'closed', 'unavailable']) {
      assert.strictEqual(
        deriveSaveStatus({ connection, unsyncedChanges: 2, unsavedSince: '2026-12-04T10:00:00.000Z' }).state,
        'offline',
        connection,
      );
    }
  });

  test('the server saying unsaved wins over saving and keeps its time', function (assert) {
    assert.deepEqual(
      deriveSaveStatus({ connection: 'connected', unsyncedChanges: 1, unsavedSince: '2026-12-04T10:00:00.000Z' }),
      { state: 'unsaved', since: '2026-12-04T10:00:00.000Z' },
    );
  });
});
