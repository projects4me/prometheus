/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupTest } from 'ember-qunit';
import Service from '@ember/service';
import config from 'prometheus/config/environment';

const HOST = 'http://mnemosyne.test';
const SECRET = 'ghp_s3cret-value-never-shown';

module('Unit | Service | mnemosyne', function (hooks) {
    setupTest(hooks);

    const realFetch = window.fetch;
    const realUrl = config.mnemosyne.url;

    hooks.beforeEach(function () {
        const refreshes = [];
        this.refreshes = refreshes;
        this.owner.register('service:session', class extends Service {
            data = { authenticated: { access_token: 'tok-1' } };
            ensureFreshToken(options = {}) {
                refreshes.push(options.force === true);
                if (options.force) {
                    this.data = { authenticated: { access_token: 'tok-2' } };
                }
                return Promise.resolve();
            }
        });
        this.fetches = [];
        this.answers = [];
        window.fetch = (url, options) => {
            this.fetches.push({ url: String(url), options });
            const answer = this.answers.shift() ?? { status: 200, body: {} };
            if (answer.network) {
                return Promise.reject(new TypeError('Failed to fetch'));
            }
            const body = answer.status === 204 ? null : JSON.stringify(answer.body ?? {});
            return Promise.resolve(new Response(body, { status: answer.status }));
        };
        this.service = this.owner.lookup('service:mnemosyne');
    });

    hooks.afterEach(function () {
        window.fetch = realFetch;
        config.mnemosyne.url = realUrl;
    });

    test('is available with a URL and not without one', function (assert) {
        assert.strictEqual(this.service.url, HOST);
        assert.true(this.service.available);

        config.mnemosyne.url = '';
        assert.false(this.service.available);
    });

    test('without a URL a call fails with unavailable and sends nothing', async function (assert) {
        config.mnemosyne.url = '';
        await assert.rejects(this.service.repositoryStatus('w1'), (error) => error.code === 'unavailable');
        assert.strictEqual(this.fetches.length, 0);
    });

    test('repositoryStatus reads the workspace status and parses it into a map with dates', async function (assert) {
        this.answers.push({
            status: 200,
            body: {
                repositories: [
                    {
                        repositoryId: 'r1',
                        credential: { set: true, updatedAt: '2026-12-01T09:00:00.000Z' },
                        index: { indexedAt: '2026-12-02T03:00:00.000Z', indexedCommit: 'abc123', lastBuild: { at: '2026-12-02T03:00:00.000Z', status: 'succeeded' } }
                    },
                    {
                        repositoryId: 'r2',
                        credential: { set: false, updatedAt: null },
                        index: { indexedAt: null, indexedCommit: null, lastBuild: null }
                    }
                ]
            }
        });

        const status = await this.service.repositoryStatus('w 1');

        const { url, options } = this.fetches[0];
        assert.strictEqual(url, `${HOST}/repositories/status?workspaceId=w+1`);
        assert.strictEqual(options.method, 'GET');
        assert.strictEqual(options.headers.Authorization, 'Bearer tok-1');
        assert.strictEqual(options.body, undefined, 'a GET has no body');
        assert.deepEqual(this.refreshes, [false], 'the token is refreshed when near expiry before the call');

        assert.true(status instanceof Map);
        assert.deepEqual([...status.keys()], ['r1', 'r2']);
        const r1 = status.get('r1');
        assert.true(r1.credential.set);
        assert.true(r1.credential.updatedAt instanceof Date);
        assert.strictEqual(r1.credential.updatedAt.toISOString(), '2026-12-01T09:00:00.000Z');
        assert.strictEqual(r1.index.indexedAt.toISOString(), '2026-12-02T03:00:00.000Z');
        assert.strictEqual(r1.index.indexedCommit, 'abc123');
        assert.strictEqual(r1.index.lastBuild.status, 'succeeded');
        assert.strictEqual(r1.index.lastBuild.at.toISOString(), '2026-12-02T03:00:00.000Z');
        assert.deepEqual(status.get('r2'), {
            credential: { set: false, updatedAt: null },
            index: { indexedAt: null, indexedCommit: null, lastBuild: null }
        });
    });

    test('setCredential PUTs the secret as JSON and returns the parsed updatedAt', async function (assert) {
        this.answers.push({ status: 200, body: { updatedAt: '2026-12-05T10:00:00.000Z' } });

        const result = await this.service.setCredential('r/1', SECRET);

        const { url, options } = this.fetches[0];
        assert.strictEqual(url, `${HOST}/repositories/r%2F1/credential`);
        assert.strictEqual(options.method, 'PUT');
        assert.strictEqual(options.headers.Authorization, 'Bearer tok-1');
        assert.strictEqual(options.headers['Content-Type'], 'application/json');
        assert.deepEqual(JSON.parse(options.body), { secret: SECRET });
        assert.strictEqual(result.updatedAt.toISOString(), '2026-12-05T10:00:00.000Z');
        assert.notOk(Object.values(this.service).includes(SECRET), 'the secret is not kept on the service');
    });

    test('setCredential refuses an empty or too long secret before sending', async function (assert) {
        await assert.rejects(this.service.setCredential('r1', ''), (error) => error.code === 'invalid');
        await assert.rejects(this.service.setCredential('r1', 'x'.repeat(4097)), (error) => error.code === 'invalid');
        assert.strictEqual(this.fetches.length, 0);
    });

    test('removeCredential DELETEs the credential and accepts a 204', async function (assert) {
        this.answers.push({ status: 204 });

        const result = await this.service.removeCredential('r1');

        const { url, options } = this.fetches[0];
        assert.strictEqual(url, `${HOST}/repositories/r1/credential`);
        assert.strictEqual(options.method, 'DELETE');
        assert.strictEqual(options.headers.Authorization, 'Bearer tok-1');
        assert.strictEqual(options.body, undefined);
        assert.strictEqual(result, undefined);
    });

    test('a 401 forces a token refresh and retries once with the new token', async function (assert) {
        this.answers.push({ status: 401, body: { code: 'unauthorized' } }, { status: 200, body: { updatedAt: '2026-12-05T10:00:00.000Z' } });

        await this.service.setCredential('r1', SECRET);

        assert.strictEqual(this.fetches.length, 2);
        assert.deepEqual(this.refreshes, [false, true], 'the retry forces the refresh');
        assert.strictEqual(this.fetches[1].options.headers.Authorization, 'Bearer tok-2');
        assert.deepEqual(JSON.parse(this.fetches[1].options.body), { secret: SECRET }, 'the retry sends the same body');
    });

    test('a second 401 fails with unauthorized and is not retried again', async function (assert) {
        this.answers.push({ status: 401 }, { status: 401 });

        await assert.rejects(this.service.repositoryStatus('w1'), (error) => error.code === 'unauthorized' && error.status === 401);
        assert.strictEqual(this.fetches.length, 2);
    });

    test('a failed token refresh fails with unauthorized and sends nothing', async function (assert) {
        this.owner.lookup('service:session').ensureFreshToken = () => Promise.reject(new Error('refresh failed'));

        await assert.rejects(this.service.removeCredential('r1'), (error) => error.code === 'unauthorized');
        assert.strictEqual(this.fetches.length, 0);
    });

    [
        [403, 'forbidden'],
        [404, 'not_found'],
        [400, 'invalid'],
        [422, 'invalid'],
        [500, 'unavailable'],
        [502, 'unavailable'],
        [503, 'unavailable']
    ].forEach(([status, code]) => {
        test(`a ${status} fails with ${code}`, async function (assert) {
            this.answers.push({ status, body: { code } });

            await assert.rejects(this.service.setCredential('r1', SECRET), (error) => error.name === 'MnemosyneError' && error.code === code && error.status === status);
            assert.strictEqual(this.fetches.length, 1, 'only a 401 is retried');
        });
    });

    test('a network error fails with unavailable', async function (assert) {
        this.answers.push({ network: true });

        await assert.rejects(this.service.repositoryStatus('w1'), (error) => error.code === 'unavailable' && error.status === null);
    });

    test('an unreadable body fails with unavailable', async function (assert) {
        window.fetch = () => Promise.resolve(new Response('<html>', { status: 200 }));

        await assert.rejects(this.service.repositoryStatus('w1'), (error) => error.code === 'unavailable');
    });

    test('no thrown error carries the secret or the token', async function (assert) {
        const errors = [];
        for (const answer of [{ status: 422, body: { code: 'invalid', secret: SECRET } }, { status: 503 }, { network: true }, { status: 401 }]) {
            this.answers = answer.status === 401 ? [answer, answer] : [answer];
            try {
                await this.service.setCredential('r1', SECRET);
            } catch (error) {
                errors.push(error);
            }
        }
        try {
            await this.service.setCredential('r1', `${SECRET}${'x'.repeat(4096)}`);
        } catch (error) {
            errors.push(error);
        }

        assert.strictEqual(errors.length, 5);
        for (const error of errors) {
            const text = `${error.message} ${error.stack ?? ''} ${JSON.stringify(error)} ${String(error)}`;
            assert.false(text.includes(SECRET), `${error.code}: no secret`);
            assert.false(/tok-[12]/.test(text), `${error.code}: no token`);
        }
    });
});
