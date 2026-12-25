import { module, test } from 'qunit';
import { formatSpan, grafanaTraceUrl, runReference, spanBetween, traceIdOf } from 'prometheus/utils/workflow/run-facts';

module('Unit | Utility | workflow/run-facts', function () {
    test('traceIdOf reads the trace id of a W3C traceparent', function (assert) {
        assert.strictEqual(traceIdOf('00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'), '4bf92f3577b34da6a3ce929d0e0e4736');
        assert.strictEqual(traceIdOf(null), null);
        assert.strictEqual(traceIdOf('garbage'), null);
    });

    test('runReference is the first 8 characters of the id', function (assert) {
        assert.strictEqual(runReference('3f9a1c2e-1111-2222'), '3f9a1c2e');
        assert.strictEqual(runReference(7), '7');
    });

    test('formatSpan and spanBetween', function (assert) {
        assert.strictEqual(formatSpan(134000), '2m 14s');
        assert.strictEqual(formatSpan(45000), '45s');
        assert.strictEqual(formatSpan(3780000), '1h 3m');
        assert.strictEqual(spanBetween('2026-12-25 10:00:00', '2026-12-25 10:02:14'), 134000);
        assert.strictEqual(spanBetween(null, null), null);
    });

    test('grafanaTraceUrl builds the Explore link of the trace', function (assert) {
        let url = new URL(grafanaTraceUrl('https://grafana.example.com/', 'abc123'));
        assert.strictEqual(url.origin + url.pathname, 'https://grafana.example.com/explore');
        let state = JSON.parse(url.searchParams.get('left'));
        assert.strictEqual(state.queries[0].query, 'abc123');
        assert.strictEqual(state.datasource, 'tempo');
    });

    test('grafanaTraceUrl is null without a Grafana url or a trace id', function (assert) {
        assert.strictEqual(grafanaTraceUrl('', 'abc123'), null);
        assert.strictEqual(grafanaTraceUrl(undefined, 'abc123'), null);
        assert.strictEqual(grafanaTraceUrl('https://grafana.example.com', null), null);
        assert.strictEqual(grafanaTraceUrl('javascript:alert(1)', 'abc123'), null);
    });
});
