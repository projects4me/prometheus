import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Service | banners', function (hooks) {
    setupTest(hooks);

    hooks.beforeEach(function () {
        this.banners = this.owner.lookup('service:banners');
    });

    test('empty text shows nothing', function (assert) {
        assert.strictEqual(this.banners.show({ text: '  ' }), null);
        assert.strictEqual(this.banners.items.length, 0);
    });

    test('the most serious banner is current, the newest of equals; the others wait', function (assert) {
        let info = this.banners.show({ kind: 'info', text: 'Info' });
        assert.strictEqual(this.banners.current, info);
        let warn = this.banners.show({ kind: 'warn', text: 'Warn' });
        assert.strictEqual(this.banners.current, warn, 'higher severity replaces lower');
        let laterInfo = this.banners.show({ kind: 'info', text: 'Later info' });
        assert.strictEqual(this.banners.current, warn, 'lower severity does not replace');
        let warn2 = this.banners.show({ kind: 'warn', text: 'Warn 2' });
        assert.strictEqual(this.banners.current, warn2, 'newest of equals');
        warn2.dismiss();
        warn.dismiss();
        assert.strictEqual(this.banners.current, laterInfo, 'a waiting banner shows when the current one leaves');
    });

    test('an unknown kind is warn; actions are capped at two and need a handler', function (assert) {
        let banner = this.banners.show({
            kind: 'weird',
            text: 'Text',
            actions: [
                { label: 'A', onAction() {} },
                { label: 'B', onAction() {} },
                { label: 'C', onAction() {} },
                { label: 'No handler' }
            ]
        });
        assert.strictEqual(banner.kind, 'warn');
        assert.deepEqual(banner.actions.map((item) => item.label), ['A', 'B']);
    });

    test('a banner the user closed with a key does not come back this session', function (assert) {
        let banner = this.banners.show({ key: 'tz', text: 'Timezone' });
        this.banners.close(banner);
        assert.strictEqual(this.banners.items.length, 0);
        assert.strictEqual(this.banners.show({ key: 'tz', text: 'Timezone' }), null);
        let other = this.banners.show({ key: 'other', text: 'Other' });
        other.dismiss();
        assert.ok(this.banners.show({ key: 'other', text: 'Other' }), 'dismissing in code is not closing');
    });

    test('update changes the banner in place, keeps what it is not given, and restores it after it left', function (assert) {
        let banner = this.banners.show({ kind: 'info', text: 'Before', dismissible: false });
        banner.update({ kind: 'err', text: 'After' });
        assert.strictEqual(banner.kind, 'err');
        assert.strictEqual(banner.text, 'After');
        assert.false(banner.dismissible);
        banner.dismiss();
        banner.update({ text: 'Back' });
        assert.strictEqual(this.banners.current, banner);
    });
});
