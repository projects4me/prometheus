import { module, test } from 'qunit';
import PageSelection from 'prometheus/utils/state/page-selection';

module('Unit | Utility | state/page-selection', function () {
	function controller() {
		return {
			page: 1,
			model: [{ id: '1' }, { id: '2' }],
			selectedIds: {},
			getSelectedIds() {
				return Object.values(this.selectedIds).flat();
			},
			setRowsSelected(ids, on) {
				let current = this.selectedIds[this.page] || [];
				this.selectedIds = { ...this.selectedIds, [this.page]: on ? [...new Set([...current, ...ids])] : current.filter((i) => !ids.includes(i)) };
			},
			clearSelection() {
				this.selectedIds = {};
			},
		};
	}

	test('it reads and writes the controller\'s page-keyed ids', function (assert) {
		let c = controller();
		let selection = new PageSelection(c);
		selection.set(['1', 2], true);
		assert.deepEqual(selection.ids, ['1', '2']);
		assert.strictEqual(selection.count, 2);
		assert.true(selection.has(1));
		assert.strictEqual(selection.stateFor(c.model), 'all');
		selection.set(['1'], false);
		assert.strictEqual(selection.stateFor(c.model), 'some');
		selection.clear();
		assert.strictEqual(selection.count, 0);
	});
});
