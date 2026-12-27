/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';

module('Unit | Service | integration-connection-create', function (hooks) {
    setupTest(hooks);

    function stubbed(owner, save) {
        let record = { id: '7', hookUrl: '/hook/7', hookSecret: 's3', unloaded: 0, save, unloadRecord() { this.unloaded++; } };
        owner.lookup('service:store').createRecord = () => record;
        return record;
    }

    test('it returns the hook values and unloads the record', async function (assert) {
        let record = stubbed(this.owner, async () => {});
        let result = await this.owner.lookup('service:integration-connection-create').create({});
        assert.deepEqual(result, { id: '7', hookUrl: '/hook/7', hookSecret: 's3' });
        assert.strictEqual(record.unloaded, 1);
    });

    test('a refused save rejects and unloads the draft', async function (assert) {
        let record = stubbed(this.owner, async () => {
            throw new Error('422');
        });
        await assert.rejects(this.owner.lookup('service:integration-connection-create').create({}), /422/);
        assert.strictEqual(record.unloaded, 1);
    });
});
