import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import { MAX_TOASTS, toastKind } from 'prometheus/services/toasts';

module('Unit | Service | toasts', function (hooks) {
    setupTest(hooks);

    hooks.beforeEach(function () {
        this.toasts = this.owner.lookup('service:toasts');
    });

    test('shows a toast with its kind, text, duration and action', function (assert) {
        let onAction = () => {};
        let toast = this.toasts.show({ kind: 'info', text: 'Moved.', duration: 2000, actionLabel: 'Undo', onAction });

        assert.deepEqual(this.toasts.items, [toast]);
        assert.strictEqual(toast.kind, 'info');
        assert.strictEqual(toast.text, 'Moved.');
        assert.strictEqual(toast.duration, 2000);
        assert.strictEqual(toast.actionLabel, 'Undo');
        assert.strictEqual(toast.onAction, onAction);
    });

    test('maps kinds and Messenger types, and anything else to info', function (assert) {
        assert.strictEqual(toastKind('ok'), 'ok');
        assert.strictEqual(toastKind('success'), 'ok');
        assert.strictEqual(toastKind('err'), 'err');
        assert.strictEqual(toastKind('error'), 'err');
        assert.strictEqual(toastKind('danger'), 'err');
        assert.strictEqual(toastKind('info'), 'info');
        assert.strictEqual(toastKind('warning'), 'info');
        assert.strictEqual(toastKind(undefined), 'info');
        assert.strictEqual(this.toasts.show({ text: 'x' }).kind, 'ok', 'ok by default');
    });

    test('shows nothing for empty text', function (assert) {
        assert.strictEqual(this.toasts.show({ text: '' }), null);
        assert.strictEqual(this.toasts.show({ text: '   ' }), null);
        assert.strictEqual(this.toasts.show({}), null);
        assert.strictEqual(this.toasts.show(), null);
        assert.strictEqual(this.toasts.items.length, 0);
    });

    test('keeps three at most; the oldest leaves first', function (assert) {
        let shown = [1, 2, 3, 4].map((n) => this.toasts.show({ text: `t${n}` }));

        assert.strictEqual(this.toasts.items.length, MAX_TOASTS);
        assert.deepEqual(this.toasts.items, shown.slice(1));
    });

    test('updates a toast in place and dismisses it', function (assert) {
        let toast = this.toasts.show({ kind: 'info', text: 'Working', duration: 0 });

        toast.update({ kind: 'success', text: 'Done', duration: 3000 });
        assert.strictEqual(toast.kind, 'ok');
        assert.strictEqual(toast.text, 'Done');
        assert.strictEqual(toast.duration, 3000);
        assert.deepEqual(this.toasts.items, [toast]);

        toast.dismiss();
        assert.strictEqual(this.toasts.items.length, 0);
        toast.dismiss();
        this.toasts.dismiss(toast);
        assert.strictEqual(this.toasts.items.length, 0, 'dismissing twice is ignored');
    });

    test('an update after the toast left puts it back as the newest', function (assert) {
        let closed = this.toasts.show({ kind: 'info', text: 'Working', duration: 0 });
        closed.dismiss();
        closed.update({ kind: 'ok', text: 'Done' });
        assert.deepEqual(this.toasts.items, [closed], 'a closed toast comes back');

        let others = [1, 2, 3].map((n) => this.toasts.show({ text: `t${n}` }));
        assert.false(this.toasts.items.includes(closed), 'pushed out by newer toasts');
        closed.update({ kind: 'err', text: 'Failed' });
        assert.deepEqual(this.toasts.items, [...others.slice(1), closed], 'an evicted toast comes back as the newest');
    });

    test('clear takes every toast off', function (assert) {
        this.toasts.show({ text: 'a' });
        this.toasts.show({ text: 'b' });
        this.toasts.clear();
        assert.strictEqual(this.toasts.items.length, 0);
    });
});
