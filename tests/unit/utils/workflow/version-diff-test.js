/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { diffVersions } from 'prometheus/utils/workflow/version-diff';

const node = (id, extra = {}) => ({ id, category: 'action', kind: 'notify', name: null, config: {}, positionX: 0, positionY: 0, ...extra });
const edge = (id, fromNodeId, toNodeId, fromPort = 'next') => ({ id, fromNodeId, fromPort, toNodeId });

module('Unit | Utility | workflow/version-diff', function() {
    test('identical snapshots have no differences', function(assert) {
        let graph = { nodes: [node('1'), node('2')], edges: [edge('1', '1', '2')] };
        let diff = diffVersions(graph, JSON.parse(JSON.stringify(graph)));
        assert.true(diff.isEmpty);
        assert.strictEqual(diff.moved, 0);
    });

    test('steps are added and removed by id', function(assert) {
        let diff = diffVersions({ nodes: [node('1'), node('2')], edges: [] }, { nodes: [node('2'), node('3', { name: 'New' })], edges: [] });
        assert.deepEqual(diff.steps.added.map(step => step.id), ['3']);
        assert.strictEqual(diff.steps.added[0].name, 'New');
        assert.deepEqual(diff.steps.removed.map(step => step.id), ['1']);
        assert.false(diff.isEmpty);
    });

    test('a step is changed by name, kind or any config key, ignoring key order', function(assert) {
        let from = { nodes: [node('1', { config: { a: 1, b: { x: 1, y: 2 } } }), node('2')], edges: [] };
        let to = {
            nodes: [node('1', { name: 'Renamed', config: { b: { y: 2, x: 1 }, a: 2, c: 'new' } }), node('2', { kind: 'assign' })],
            edges: []
        };
        let diff = diffVersions(from, to);
        assert.strictEqual(diff.steps.changed.length, 2);
        let first = diff.steps.changed.find(step => step.id === '1');
        assert.deepEqual(first.changes.map(change => `${change.field}:${change.key}`), ['name:name', 'config:a', 'config:c']);
        assert.deepEqual(first.changes[1], { field: 'config', key: 'a', from: 1, to: 2 });
        assert.deepEqual(diff.steps.changed.find(step => step.id === '2').changes, [{ field: 'kind', key: 'kind', from: 'notify', to: 'assign' }]);
    });

    test('a removed config key shows as changed to empty', function(assert) {
        let diff = diffVersions({ nodes: [node('1', { config: { a: 1 } })], edges: [] }, { nodes: [node('1')], edges: [] });
        assert.deepEqual(diff.steps.changed[0].changes, [{ field: 'config', key: 'a', from: 1, to: null }]);
    });

    test('steps that only moved are counted, not listed', function(assert) {
        let diff = diffVersions({ nodes: [node('1'), node('2')], edges: [] }, { nodes: [node('1', { positionX: 50 }), node('2', { positionY: 9 })], edges: [] });
        assert.strictEqual(diff.moved, 2);
        assert.true(diff.isEmpty);
    });

    test('connections are added and removed, a changed port or target is one of each', function(assert) {
        let from = { nodes: [node('1'), node('2', { name: 'Old two' }), node('3')], edges: [edge('1', '1', '2'), edge('2', '2', '3')] };
        let to = { nodes: [node('1'), node('2', { name: 'Old two' }), node('3'), node('4', { name: 'Four' })], edges: [edge('1', '1', '4'), edge('3', '3', '4')] };
        let diff = diffVersions(from, to);
        assert.deepEqual(diff.connections.added.map(connection => connection.id), ['1', '3']);
        assert.deepEqual(diff.connections.removed.map(connection => connection.id), ['1', '2']);
        assert.strictEqual(diff.connections.added[0].to.name, 'Four');
        assert.strictEqual(diff.connections.removed[0].to.name, 'Old two');
    });

    test('empty or missing snapshots compare as empty graphs', function(assert) {
        assert.true(diffVersions(undefined, { nodes: [], edges: [] }).isEmpty);
        assert.strictEqual(diffVersions({ nodes: [], edges: [] }, { nodes: [node('1')], edges: [] }).steps.added.length, 1);
    });
});
