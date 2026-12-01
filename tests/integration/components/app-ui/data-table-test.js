import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render, click, settled } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import { setComponentTemplate } from '@ember/component';
import templateOnly from '@ember/component/template-only';
import Selection from 'prometheus/utils/state/selection';

module('Integration | Component | app-ui/data-table', function (hooks) {
	setupRenderingTest(hooks);

	hooks.beforeEach(function () {
		this.calls = [];
		this.onSort = (key) => this.calls.push(['sort', key]);
		this.onSelect = (id, checked) => this.calls.push(['select', id, checked]);
		this.columns = [
			{ key: 'name', label: 'Name', sortable: true, sortKey: 'Agent.name', class: 'name-cell' },
			{ key: 'models', label: 'Models' },
		];
		this.rows = [
			{ id: 1, name: 'Achilles', models: 'sonnet' },
			{ id: 2, name: 'Argus', models: 'opus' },
		];
		this.set('sort', 'Agent.name');
		this.set('order', 'asc');
	});

	test('it draws one header per column and one row per record with the values', async function (assert) {
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} />`);
		assert.dom('[data-test-data-table-header]').exists({ count: 2 });
		assert.dom('[data-test-data-table-header="name"]').includesText('Name');
		assert.dom('[data-test-data-table-row]').exists({ count: 2 });
		assert.dom('[data-test-data-table-row="2"] [data-test-data-table-cell="models"]').hasText('opus');
		assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="name"]').hasClass('name-cell');
		assert.dom('[data-test-data-table-select]').doesNotExist();
	});

	test('the cell block draws the cells', async function (assert) {
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}}>
			<:cell as |record column|><b data-test-cell>{{column.key}}:{{get record column.key}}</b></:cell>
		</AppUi::DataTable>`);
		assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="name"] [data-test-cell]').hasText('name:Achilles');
	});

	test('a cell component draws its column with the record', async function (assert) {
		this.owner.register(
			'component:test-name-cell',
			setComponentTemplate(hbs`<i data-test-cell-component>{{@record.name}}/{{@column.key}}</i>`, templateOnly()),
		);
		this.columns = [{ key: 'name', label: 'Name', cell: 'test-name-cell' }];
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}}>
			<:cell><b data-test-cell>block</b></:cell>
		</AppUi::DataTable>`);
		assert.dom('[data-test-cell]').doesNotExist('the cell component wins over the block');
		assert.dom('[data-test-data-table-row="1"] [data-test-cell-component]').hasText('Achilles/name');
	});

	test('sortable columns draw the sort state and report the sort key', async function (assert) {
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @sort={{this.sort}} @order={{this.order}} @onSort={{this.onSort}} />`);
		assert.dom('[data-test-data-table-sort]').exists({ count: 1 });
		assert.dom('[data-test-data-table-sort="name"] i').hasAttribute('data-icon', 'sort-asc');
		this.set('order', 'desc');
		assert.dom('[data-test-data-table-sort="name"] i').hasAttribute('data-icon', 'sort-desc');
		this.set('sort', 'Agent.modelConfig');
		assert.dom('[data-test-data-table-sort="name"] i').hasAttribute('data-icon', 'sort');
		await click('[data-test-data-table-sort="name"]');
		assert.deepEqual(this.calls, [['sort', 'Agent.name']]);
	});

	test('selectable rows report the id and the checked state', async function (assert) {
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @selectable={{true}} @onSelect={{this.onSelect}} />`);
		assert.dom('th.app-ui-data-table__select').exists();
		assert.dom('[data-test-data-table-row="1"] [data-test-data-table-select]').hasAttribute('data-select', '1');
		await click('[data-test-data-table-row="1"] [data-test-data-table-select]');
		await click('[data-test-data-table-row="1"] [data-test-data-table-select]');
		assert.deepEqual(this.calls, [
			['select', '1', true],
			['select', '1', false],
		]);
	});

	test('row actions and the empty state come from blocks', async function (assert) {
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}}>
			<:rowActions as |record|><button type="button" data-test-edit={{record.id}}>Edit</button></:rowActions>
		</AppUi::DataTable>`);
		assert.dom('[data-test-data-table-row="2"] [data-test-data-table-actions] [data-test-edit="2"]').exists();

		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{null}}>
			<:empty><span data-test-nothing>Nothing</span></:empty>
		</AppUi::DataTable>`);
		assert.dom('[data-test-data-table-row]').doesNotExist();
		assert.dom('[data-test-data-table-empty] [data-test-nothing]').exists();
		assert.dom('[data-test-data-table-actions]').doesNotExist();
	});

	test('the sort icon shows on every sortable column and the applied one is marked', async function (assert) {
		this.columns = [
			{ key: 'name', label: 'Name', sortable: true },
			{ key: 'models', label: 'Models', sortable: true },
		];
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @sort="name" @order="asc" />`);
		assert.dom('[data-test-data-table-sort="models"] i').hasAttribute('data-icon', 'sort');
		assert.dom('[data-test-data-table-sort="models"]').doesNotHaveClass('active');
		assert.dom('[data-test-data-table-sort="name"]').hasClass('is-active');
	});

	test('the select-all box reports and the selection spans pages', async function (assert) {
		this.set('selectedIds', ['9']);
		this.onSelectAll = (rows, checked) => this.calls.push(['all', rows.length, checked]);
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @selectable={{true}} @selectedIds={{this.selectedIds}} @onSelectAll={{this.onSelectAll}} />`);
		assert.dom('[data-quick-list-select-all]').hasAttribute('data-state', 'none');
		await click('[data-quick-list-select-all]');
		assert.deepEqual(this.calls, [['all', 2, true]]);
		this.set('selectedIds', ['9', '1', '2']);
		assert.dom('[data-quick-list-select-all]').hasAttribute('data-state', 'all');
		assert.dom('[data-test-data-table-row="1"] [data-test-data-table-select]').hasAttribute('aria-pressed', 'true');
	});

	test('a shared selection is kept across pages and reported', async function (assert) {
		this.selection = new Selection();
		this.changes = [];
		this.onSelectionChange = (ids) => this.changes.push(ids);
		this.set('page', this.rows);
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.page}} @selectable={{true}} @selection={{this.selection}} @onSelectionChange={{this.onSelectionChange}} />`);
		assert.dom('[data-quick-list-select-all]').hasAttribute('data-state', 'none');
		await click('[data-test-data-table-row="1"] [data-test-data-table-select]');
		assert.dom('[data-quick-list-select-all]').hasAttribute('data-state', 'some');

		this.set('page', [
			{ id: 3, name: 'Hector', models: 'haiku' },
			{ id: 4, name: 'Paris', models: 'sonnet' },
		]);
		assert.dom('[data-test-data-table-select][aria-pressed="true"]').doesNotExist();
		await click('[data-quick-list-select-all]');
		assert.dom('[data-test-data-table-row="3"] [data-test-data-table-select]').hasAttribute('aria-pressed', 'true');
		assert.dom('[data-test-data-table-row="4"] [data-test-data-table-select]').hasAttribute('aria-pressed', 'true');

		this.set('page', this.rows);
		assert.dom('[data-test-data-table-row="1"] [data-test-data-table-select]').hasAttribute('aria-pressed', 'true');
		assert.dom('[data-test-data-table-row="2"] [data-test-data-table-select]').hasAttribute('aria-pressed', 'false');
		assert.dom('[data-quick-list-select-all]').hasAttribute('data-state', 'some');
		assert.strictEqual(this.selection.count, 3);
		assert.deepEqual(this.changes, [['1'], ['1', '3', '4']]);

		await click('[data-test-data-table-row="1"] [data-test-data-table-select]');
		assert.false(this.selection.has(1));
		assert.deepEqual(this.selection.ids, ['3', '4']);
	});

	test('rows group by a key and a group collapses', async function (assert) {
		this.groupKey = (r) => r.models;
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @groupKey={{this.groupKey}} />`);
		assert.dom('[data-test-data-table-group]').exists({ count: 2 });
		await click('[data-test-data-table-group="opus"] [data-test-data-table-group-toggle]');
		assert.dom('[data-test-data-table-row="2"]').doesNotExist();
		assert.dom('[data-test-data-table-row="1"]').exists();
	});

	test('a second line and the more actions menu show', async function (assert) {
		this.columns = [{ key: 'name', label: 'Name', subKey: 'models' }];
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}}>
			<:moreActions as |record|><button type="button" data-test-more-item={{record.id}}>Del</button></:moreActions>
		</AppUi::DataTable>`);
		assert.dom('[data-test-data-table-row="1"] [data-test-data-table-sub="name"]').hasText('sonnet');
		assert.dom('[data-test-data-table-more-menu]').doesNotExist();
		await click('[data-test-data-table-row="1"] [data-test-data-table-more]');
		assert.dom('[data-test-more-item="1"]').exists();
	});

	test('row check buttons use the QuickList icons and mark the selected row', async function (assert) {
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @selectable={{true}} />`);
		let btn = '[data-test-data-table-row="1"] [data-test-data-table-select]';
		assert.dom(btn).hasTagName('button').hasAttribute('aria-pressed', 'false');
		assert.dom(`${btn} i`).hasAttribute('data-icon', 'square-o');
		assert.dom('[data-test-data-table-row="1"]').doesNotHaveClass('is-selected');
		await click(btn);
		assert.dom(btn).hasAttribute('aria-pressed', 'true');
		assert.dom(`${btn} i`).hasAttribute('data-icon', 'check-square');
		assert.dom('[data-test-data-table-row="1"]').hasClass('is-selected');
		assert.dom('[data-test-data-table-row="2"]').doesNotHaveClass('is-selected');
	});

	test('the select-all button shows none, some and all', async function (assert) {
		this.selection = new Selection();
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @selectable={{true}} @selection={{this.selection}} />`);
		assert.dom('[data-quick-list-select-all] i').hasAttribute('data-icon', 'square-o');
		await click('[data-test-data-table-row="1"] [data-test-data-table-select]');
		assert.dom('[data-quick-list-select-all] i').hasAttribute('data-icon', 'minus-square-o');
		await click('[data-test-data-table-row="2"] [data-test-data-table-select]');
		assert.dom('[data-quick-list-select-all] i').hasAttribute('data-icon', 'check-square');
	});

	test('row actions are icon buttons next to the more menu', async function (assert) {
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}}>
			<:rowActions as |record|><button type="button" class="btn btn-box-tool" title="Edit" aria-label="Edit" data-test-edit={{record.id}}><i class="fa fa-pencil"></i></button></:rowActions>
			<:moreActions as |record|><button type="button">Del {{record.id}}</button></:moreActions>
		</AppUi::DataTable>`);
		assert.dom('[data-test-data-table-row="1"] td.app-ui-data-table__actions .btn-box-tool').exists();
		assert.dom('[data-test-data-table-row="1"] td.app-ui-data-table__actions [data-test-data-table-more] .app-ui-dropdown__trigger').hasAttribute('aria-label');
	});

	test('the actions header and cells stay table cells', async function (assert) {
		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}}>
			<:rowActions as |record|><button type="button">Edit {{record.id}}</button></:rowActions>
		</AppUi::DataTable>`);
		assert.strictEqual(getComputedStyle(this.element.querySelector('th.app-ui-data-table__actions')).display, 'table-cell');
		assert.strictEqual(getComputedStyle(this.element.querySelector('td.app-ui-data-table__actions')).display, 'table-cell');

		await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} />`);
		for (const cell of this.element.querySelectorAll('th.app-ui-data-table__actions, td.app-ui-data-table__actions')) {
			assert.strictEqual(getComputedStyle(cell).display, 'table-cell');
		}
	});

	module('tree rows', function (hooks) {
		hooks.beforeEach(function () {
			this.toggled = [];
			this.onToggle = (record) => this.toggled.push(record.id);
			this.isExpandable = (record) => record.children;
			this.groupKey = (record) => record.group;
			this.groupLabel = (key) => key;
			this.treeRows = [
				{ id: 'b1', name: 'Blocked by', level: 1, group: 'blocks', children: true },
				{ id: 'b2', name: 'Child', level: 2, group: 'blocks', children: false },
				{ id: 'me', name: 'Current', level: 1, group: null, children: true },
				{ id: 'r1', name: 'Relates', level: 1, group: 'relates', children: true },
			];
			this.set('expandedIds', ['b1']);
			this.set('loadingIds', []);
		});

		test('it indents by depth and draws the caret states', async function (assert) {
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.treeRows}} @depthKey="level"
				@isExpandable={{this.isExpandable}} @expandedIds={{this.expandedIds}} @loadingIds={{this.loadingIds}}
				@onToggle={{this.onToggle}} />`);
			assert.dom('[data-test-data-table-row="b2"] [data-test-data-table-cell="name"]').hasClass('app-ui-data-table__cell--depth-2');
			assert.dom('[data-test-data-table-row="b2"] [data-test-data-table-cell="models"]').doesNotHaveClass('app-ui-data-table__cell--depth-2');
			assert.dom('[data-test-data-table-row="b1"] [data-test-data-table-cell="name"]').hasClass('app-ui-data-table__cell--depth-1');
			assert.dom('[data-test-data-table-row="b1"] [data-test-data-table-toggle]').hasAttribute('aria-expanded', 'true');
			assert.dom('[data-test-data-table-row="b1"] [data-test-data-table-toggle] i').hasAttribute('data-icon', 'caret-down');
			assert.dom('[data-test-data-table-row="r1"] [data-test-data-table-toggle]').hasAttribute('aria-expanded', 'false');
			assert.dom('[data-test-data-table-row="r1"] [data-test-data-table-toggle] i').hasAttribute('data-icon', 'caret-right');
			assert.dom('[data-test-data-table-row="b2"] [data-test-data-table-toggle]').doesNotExist('a leaf has no caret');
			assert.dom('[data-test-data-table-row="b2"] .app-ui-data-table__toggle-spacer').exists();
		});

		test('a loading row shows a spinner in place of the caret', async function (assert) {
			this.set('loadingIds', ['r1']);
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.treeRows}} @depthKey="level"
				@isExpandable={{this.isExpandable}} @expandedIds={{this.expandedIds}} @loadingIds={{this.loadingIds}} />`);
			assert.dom('[data-test-data-table-row="r1"] [data-test-data-table-toggle] i').hasAttribute('data-icon', 'spinner');
			assert.dom('[data-test-data-table-row="r1"] [data-test-data-table-toggle] i').hasClass('fa-spin');
			assert.dom('[data-test-data-table-row="r1"] [data-test-data-table-toggle]').hasAttribute('aria-busy', 'true');
			this.set('loadingIds', []);
			await settled();
			assert.dom('[data-test-data-table-row="r1"] [data-test-data-table-toggle] i').hasAttribute('data-icon', 'caret-right');
		});

		test('a caret click reports the record', async function (assert) {
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.treeRows}} @depthKey="level"
				@isExpandable={{this.isExpandable}} @expandedIds={{this.expandedIds}} @onToggle={{this.onToggle}} />`);
			await click('[data-test-data-table-row="r1"] [data-test-data-table-toggle]');
			await click('[data-test-data-table-row="b1"] [data-test-data-table-toggle]');
			assert.deepEqual(this.toggled, ['r1', 'b1']);
		});

		test('the current row is pinned: class, no caret and no row actions', async function (assert) {
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.treeRows}} @depthKey="level"
				@isExpandable={{this.isExpandable}} @currentId="me">
				<:rowActions><button type="button" class="btn btn-box-tool" data-test-row-action>Edit</button></:rowActions>
			</AppUi::DataTable>`);
			assert.dom('[data-test-data-table-row="me"]').hasClass('app-ui-data-table__row--current');
			assert.dom('[data-test-data-table-row="b1"]').doesNotHaveClass('app-ui-data-table__row--current');
			assert.dom('[data-test-data-table-row="me"] [data-test-data-table-toggle]').doesNotExist();
			assert.dom('[data-test-data-table-row="me"] [data-test-row-action]').doesNotExist();
			assert.dom('[data-test-data-table-row="me"] td.app-ui-data-table__actions').exists('the actions cell stays so the columns line up');
			assert.dom('[data-test-data-table-row="b1"] [data-test-row-action]').exists();
		});

		test('a row with a null group renders ungrouped between the groups', async function (assert) {
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.treeRows}} @depthKey="level"
				@isExpandable={{this.isExpandable}} @groupKey={{this.groupKey}} @groupLabel={{this.groupLabel}} @currentId="me" />`);
			let order = [...this.element.querySelectorAll('tbody > tr')].map((tr) =>
				tr.hasAttribute('data-test-data-table-group')
					? `group:${tr.getAttribute('data-test-data-table-group')}`
					: tr.getAttribute('data-test-data-table-row'),
			);
			assert.deepEqual(order, ['group:blocks', 'b1', 'b2', 'me', 'group:relates', 'r1']);
			await click('[data-test-data-table-group="blocks"] [data-test-data-table-group-toggle]');
			assert.dom('[data-test-data-table-row="b1"]').doesNotExist();
			assert.dom('[data-test-data-table-row="me"]').exists();
		});

		test('without the tree args list tables are unchanged', async function (assert) {
			this.groupKey = (record) => (record.models === 'opus' ? null : record.models);
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @groupKey={{this.groupKey}} @groupLabel={{this.groupLabel}} />`);
			assert.dom('[data-test-data-table-toggle]').doesNotExist();
			assert.dom('.app-ui-data-table__toggle-spacer').doesNotExist();
			assert.dom('.app-ui-data-table__row--current').doesNotExist();
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="name"]').hasClass('name-cell');
			assert.dom('[class*="__cell--depth"]').doesNotExist();
			assert.dom('tr.app-ui-data-table__group').exists({ count: 2 }, 'a null key still forms the None group');
		});
	});

	module('column roles, loading and the phone sort control', function () {
		test('the first column is main unless a column says so, and each cell carries its role', async function (assert) {
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} />`);
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="name"]').hasClass('app-ui-data-table__cell--main');
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="models"]').hasClass('app-ui-data-table__cell--default');
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="models"]').hasAttribute('data-label', 'Models');

			this.set('columns', [
				{ key: 'name', label: 'Name', role: 'lo' },
				{ key: 'models', label: 'Models', role: 'main' },
				{ key: 'id', label: 'Id', role: 'end' },
				{ key: 'kind', label: 'Kind', role: 'opt' },
				{ key: 'other', label: 'Other', role: 'bogus' },
			]);
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="name"]').hasClass('app-ui-data-table__cell--lo');
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="models"]').hasClass('app-ui-data-table__cell--main');
			assert.dom('[data-test-data-table-header="id"]').hasClass('app-ui-data-table__cell--end');
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="kind"]').hasClass('app-ui-data-table__cell--opt');
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="other"]').hasClass('app-ui-data-table__cell--default');

			this.set('columns', [{ key: 'name', label: 'Name' }, { key: 'models', label: '', role: 'end' }]);
			assert.dom('[data-test-data-table-row="1"] [data-test-data-table-cell="models"]').doesNotHaveAttribute('data-label', 'an empty label leaves no phone-card prefix');
		});

		test('the sorted header carries aria-sort', async function (assert) {
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @sort={{this.sort}} @order={{this.order}} @onSort={{this.onSort}} />`);
			assert.dom('[data-test-data-table-header="name"]').hasAttribute('aria-sort', 'ascending');
			assert.dom('[data-test-data-table-header="models"]').doesNotHaveAttribute('aria-sort');
			this.set('order', 'desc');
			assert.dom('[data-test-data-table-header="name"]').hasAttribute('aria-sort', 'descending');
		});

		test('@isLoading shows skeleton rows in the shape of the columns instead of the rows', async function (assert) {
			this.set('isLoading', true);
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @selectable={{true}} @isLoading={{this.isLoading}} />`);
			assert.dom('[data-test-data-table]').hasAttribute('aria-busy', 'true');
			assert.dom('[data-test-data-table-loading]').hasAttribute('role', 'status');
			assert.dom('[data-test-data-table-skeleton]').exists({ count: 5 });
			assert.dom('[data-test-data-table-skeleton="0"] td').exists({ count: 3 }, 'the select cell and one cell per column');
			assert.dom('[data-test-data-table-row]').doesNotExist();
			assert.dom('[data-test-data-table-empty]').doesNotExist();

			this.set('isLoading', false);
			assert.dom('[data-test-data-table-skeleton]').doesNotExist();
			assert.dom('[data-test-data-table-row]').exists({ count: 2 });
			assert.dom('[data-test-data-table]').doesNotHaveAttribute('aria-busy');
			assert.dom('[data-test-data-table-loading]').doesNotExist();
		});

		test('the sort control lists the sortable columns and flips the order of the applied one', async function (assert) {
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @sort={{this.sort}} @order={{this.order}} @onSort={{this.onSort}} />`);
			assert.dom('[data-test-data-table-sort-bar]').exists();
			assert.dom('[data-test-data-table-sort-menu]').includesText('Name');

			await click('[data-test-data-table-sort-menu] .app-ui-dropdown__trigger');
			assert.dom('[data-test-data-table-sort-option]').exists({ count: 1 });
			await click('[data-test-data-table-sort-option="name"]');
			await click('[data-test-data-table-sort-order]');
			assert.deepEqual(this.calls, [['sort', 'Agent.name'], ['sort', 'Agent.name']]);
		});

		test('there is no sort control without @onSort, a sortable column or the header', async function (assert) {
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} />`);
			assert.dom('[data-test-data-table-sort-bar]').doesNotExist();
			await render(hbs`<AppUi::DataTable @columns={{this.columns}} @rows={{this.rows}} @onSort={{this.onSort}} @hideHeader={{true}} />`);
			assert.dom('[data-test-data-table-sort-bar]').doesNotExist();
		});
	});
});
