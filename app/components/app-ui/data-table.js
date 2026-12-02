/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action, get } from '@ember/object';
import { tracked, cached } from '@glimmer/tracking';
import { groupItems } from 'prometheus/utils/quick-list/group-items';
import { groupInPlace } from 'prometheus/utils/data-table/group-in-place';

/**
 * The deepest level that gets its own indent; deeper rows share it.
 *
 * @property MAX_DEPTH
 * @type Number
 */
const MAX_DEPTH = 8; // keep in step with the @for loop in app/styles/components/app-ui/data-table.scss

/**
 * The column roles (docs/ui/patterns/tables-on-phones.md). A column without one of these is a default column.
 *
 * @property ROLES
 * @type Array
 */
const ROLES = ['main', 'opt', 'lo', 'end'];

/**
 * How many skeleton rows `@isLoading` shows.
 *
 * @property SKELETON_ROWS
 * @type Number
 */
const SKELETON_ROWS = 5;

/**
 * A slim list table: one header per column descriptor, one row per record, an optional check button per row and
 * a row actions cell. It only displays what it is given; sorting and selection are reported out.
 *
 * A column is `{ key, label, sortable, sortKey, cell, class, subKey, role }`. `role` is `main` (the record's name,
 * one per table; wraps, sticky when the table scrolls sideways, the card title on phones), `opt` (hidden on phones
 * except in the card's meta line), `lo` (hidden when the table's container is 700px or narrower) or `end` (right
 * aligned); any other value is a default column (short facts that never wrap). Without a `main` column the first
 * column is main. At 480px or less of container width the rows become cards and a sort control replaces the header row.
 * `@isLoading` shows skeleton rows in the shape of the columns. A cell renders the `cell` component when the
 * column names one, else the `<:cell>` block when the caller gives it, else the record's `key` value.
 *
 * Like QuickList it can show a select-all box (`@selectedIds` and `@onSelectAll`; the owner keeps the ids, so the
 * selection survives paging), group rows (`@groupKey`, `@groupLabel`) and show a second line under a cell
 * (`column.subKey`). Sort icons are always visible and the applied one is marked with the primary colour.
 * Extra row actions go into the `<:moreActions>` block, shown in an AppUi::Dropdown behind a `ellipsis-v` button.
 *
 * The row check buttons (the QuickList icon button, `aria-pressed`) carry `data-select` with the record id, so a page can find them by record.
 *
 * With `@selection` (a `Selection` from `utils/state/selection`) the row boxes and the select-all box (the rows
 * shown) read and change that selection, which the page shares with its toolbar and keeps across pages;
 * `@onSelectionChange` is then called with the selected ids. Without it, `@selectedIds`, `@onSelect` and
 * `@onSelectAll` work as before.
 *
 * Tree rows: the owner passes rows already flattened and ordered. `@depthKey` names a row's level (1 = top) and
 * indents the first column by it; `@isExpandable(record)` shows a caret button in the first cell, open when the
 * id is in `@expandedIds` and a spinner when it is in `@loadingIds`; `@onToggle(record)` reports a caret click.
 * The owner loads and inserts the child rows; the table holds no data and does no loading. `@currentId` pins one
 * row (class `app-ui-data-table__row--current`, no caret, no row actions). In tree mode groups sit where their first row
 * appears and a row whose `@groupKey` is null renders ungrouped at its position.
 *
 * `@hideHeader` leaves out the header row; `@hasMoreActions(record)` hides the more-actions menu of rows it
 * returns false for.
 *
 * @class AppUiDataTableComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <AppUi::DataTable @columns={{this.columns}} @rows={{this.model}} @sort={{this.sort}} @order={{this.order}}
 *   @selectable={{true}} @onSort={{this.sortData}} @onSelect={{this.selectRow}}>
 *   <:cell as |record column|>{{get record column.key}}</:cell>
 *   <:rowActions as |record|><LinkTo @route="app.agent.edit" @model={{record.id}}>Edit</LinkTo></:rowActions>
 *   <:empty>Nothing here</:empty>
 * </AppUi::DataTable>
 */
export default class AppUiDataTableComponent extends Component {
	@tracked collapsed = [];
	@tracked localIds = [];

	/**
	 * The shared selection model, when the caller gives one.
	 *
	 * @property selection
	 * @type Selection
	 */
	get selection() {
		return this.args.selection || null;
	}

	get controlled() {
		return !!this.selection || Array.isArray(this.args.selectedIds);
	}

	get showSelectAll() {
		return this.args.selectable && (!!this.selection || typeof this.args.onSelectAll === 'function');
	}

	/**
	 * `none`, `some` or `all` of the shown rows are selected.
	 *
	 * @property selectionState
	 * @type String
	 */
	get selectionState() {
		if (this.selection) {
			return this.selection.stateFor(this.rows);
		}
		let ids = (this.args.selectedIds || []).map(String);
		let count = this.rows.filter((r) => ids.includes(String(r.id))).length;
		return count === 0 ? 'none' : count === this.rows.length ? 'all' : 'some';
	}

	/**
	 * The rows in sections: one headed section per group when `@groupKey` is given, else one plain section.
	 *
	 * @property sections
	 * @type Array
	 */
	get sections() {
		if (typeof this.args.groupKey !== 'function') {
			return [{ plain: true, items: this.rows }];
		}
		let group = this.isTree ? groupInPlace : groupItems;
		return group(this.rows, { groupKey: this.args.groupKey, groupLabel: this.args.groupLabel }).map((s) =>
			s.plain ? s : { ...s, isCollapsed: this.collapsed.includes(s.key) },
		);
	}

	/**
	 * Whether the rows form a tree (`@depthKey` or `@isExpandable` given).
	 *
	 * @property isTree
	 * @type Boolean
	 */
	get isTree() {
		return !!this.args.depthKey || typeof this.args.isExpandable === 'function';
	}

	/**
	 * The ids of the open tree rows (`@expandedIds`) as strings, cached until the arg changes.
	 *
	 * @property expandedIdSet
	 * @type Set
	 */
	@cached
	get expandedIdSet() {
		return new Set((this.args.expandedIds || []).map(String));
	}

	/**
	 * The ids of the tree rows loading their children (`@loadingIds`) as strings, cached until the arg changes.
	 *
	 * @property loadingIdSet
	 * @type Set
	 */
	@cached
	get loadingIdSet() {
		return new Set((this.args.loadingIds || []).map(String));
	}

	/**
	 * Whether the row is the pinned current row (`@currentId`).
	 *
	 * @method isCurrent
	 * @param {Object} record the record of the row
	 * @return {Boolean}
	 */
	isCurrent = (record) => {
		let current = this.args.currentId;
		return (
			current !== undefined &&
			current !== null &&
			String(current) === String(record.id)
		);
	};

	/**
	 * The tree state of a row: its depth and indent class, and whether it has a caret, is open or is loading.
	 * Null outside tree mode.
	 *
	 * @method treeRow
	 * @param {Object} record the record of the row
	 * @return {Object|null} {depth, indentClass, expandable, expanded, loading}
	 */
	treeRow = (record) => {
		if (!this.isTree) {
			return null;
		}
		let depth = this.args.depthKey
			? parseInt(get(record, this.args.depthKey), 10)
			: 1;
		depth = depth > 0 ? depth : 1;
		let id = String(record.id);
		let expandable =
			!this.isCurrent(record) &&
			typeof this.args.isExpandable === 'function' &&
			!!this.args.isExpandable(record);
		return {
			depth,
			indentClass: `app-ui-data-table__cell--depth-${Math.min(depth, MAX_DEPTH)}`,
			expandable,
			expanded: expandable && this.expandedIdSet.has(id),
			loading: expandable && this.loadingIdSet.has(id),
		};
	};

	/**
	 * Whether the row shows the more-actions menu: always, unless `@hasMoreActions(record)` says otherwise.
	 *
	 * @method hasMore
	 * @param {Object} record the record of the row
	 * @return {Boolean}
	 */
	hasMore = (record) => typeof this.args.hasMoreActions !== 'function' || !!this.args.hasMoreActions(record);

	isSelected = (record) => {
		if (this.selection) {
			return this.selection.has(record.id);
		}
		let ids = this.controlled ? this.args.selectedIds : this.localIds;
		return ids.map(String).includes(String(record.id));
	};

	/**
	 * The column descriptors with their sort key and sort icon.
	 *
	 * @property columns
	 * @type Array
	 */
	get columns() {
		let columns = this.args.columns || [];
		let hasMain = columns.some((column) => column.role === 'main');
		return columns.map((column, index) => {
			let sortKey = column.sortKey || column.key;
			let icon = 'sort';
			let active = !!column.sortable && sortKey === this.args.sort;
			let ariaSort = 'none';
			if (active) {
				icon = this.args.order === 'desc' ? 'sort-desc' : 'sort-asc';
				ariaSort = this.args.order === 'desc' ? 'descending' : 'ascending';
			}
			let role = ROLES.includes(column.role) ? column.role : 'default';
			if (!hasMain && index === 0) {
				role = 'main';
			}
			return {
				...column,
				sortKey,
				sortIcon: icon,
				active,
				ariaSort: column.sortable ? ariaSort : undefined,
				role,
				roleClass: `app-ui-data-table__cell--${role}`,
				isFirst: index === 0,
			};
		});
	}

	/**
	 * The sortable columns, for the sort control that replaces the header row on phones.
	 *
	 * @property sortableColumns
	 * @type Array
	 */
	get sortableColumns() {
		return this.columns.filter((column) => column.sortable);
	}

	/**
	 * Whether the phone sort control is shown: the header is shown, a column is sortable and `@onSort` is given.
	 *
	 * @property showSortControl
	 * @type Boolean
	 */
	get showSortControl() {
		return !this.args.hideHeader && typeof this.args.onSort === 'function' && this.sortableColumns.length > 0;
	}

	/**
	 * The column the list is sorted by, if it is one of the sortable columns.
	 *
	 * @property sortedColumn
	 * @type Object|undefined
	 */
	get sortedColumn() {
		return this.sortableColumns.find((column) => column.active);
	}

	/**
	 * Placeholder rows while `@isLoading`; empty otherwise.
	 *
	 * @property skeletonRows
	 * @type Array
	 */
	get skeletonRows() {
		return this.args.isLoading ? Array.from({ length: SKELETON_ROWS }, (_, index) => index) : [];
	}

	/**
	 * The records to show.
	 *
	 * @property rows
	 * @type Array
	 */
	get rows() {
		let rows = this.args.rows;
		return rows ? (Array.isArray(rows) ? rows : rows.slice()) : [];
	}

	/**
	 * Reports a sort request for a sortable column.
	 *
	 * @method sort
	 * @param {Object} column the column descriptor
	 */
	@action
	sort(column) {
		this.args.onSort?.(column.sortKey);
	}

	/**
	 * Flips the order of the applied sort (the phone sort control); the owner toggles it when the same key is sent.
	 *
	 * @method toggleOrder
	 */
	@action
	toggleOrder() {
		if (this.sortedColumn) {
			this.args.onSort?.(this.sortedColumn.sortKey);
		}
	}

	@action
	toggleAll() {
		let checked = this.selectionState !== 'all';
		if (this.selection) {
			this.selection.set(this.rows.map((r) => r.id), checked);
			this.args.onSelectionChange?.(this.selection.ids);
			return;
		}
		this.args.onSelectAll?.(this.rows, checked);
	}

	/**
	 * Reports a caret click on a tree row; the owner loads or removes the child rows.
	 *
	 * @method toggleRow
	 * @param {Object} record the record of the row
	 */
	@action
	toggleRow(record) {
		this.args.onToggle?.(record);
	}

	@action
	toggleGroup(key) {
		this.collapsed = this.collapsed.includes(key) ? this.collapsed.filter((k) => k !== key) : [...this.collapsed, key];
	}

	/**
	 * Reports that a row was checked or unchecked; with `@selection`, changes it and reports the ids.
	 *
	 * @method select
	 * @param {Object} record the record of the row
	 */
	@action
	select(record) {
		let checked = !this.isSelected(record);
		if (this.selection) {
			this.selection.set([record.id], checked);
			this.args.onSelectionChange?.(this.selection.ids);
			return;
		}
		if (!this.controlled) {
			let id = String(record.id);
			this.localIds = checked ? [...this.localIds, id] : this.localIds.filter((i) => i !== id);
		}
		this.args.onSelect?.(String(record.id), checked);
	}
}
