/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * The groups of the Developer Component Library, in the order the Components
 * box shows them.
 *
 * @property GROUPS
 * @type {Array<string>}
 * @public
 */
export const GROUPS = ['Actions', 'Lists', 'Search', 'Forms', 'Overlays', 'Feedback', 'Menus', 'Navigation', 'Display'];

/**
 * The registered library entries, in display order. Each entry is
 * `{ name, label, group, status, summary, usedIn, demo, doc, variants }`:
 * - `name`: url segment of the entry page (`/app/developer/components/:name`);
 * - `group`: one of `GROUPS`;
 * - `status`: `stable` or `experimental`;
 * - `usedIn`: `[{ label, route }]`, screens that use the component (`route` is omitted for screens that need
 *   a route parameter, which show as plain text);
 * - `demo`: the component rendered on the entry page;
 * - `doc`: the file name of its documentation in `public/ui-docs`;
 * - `variants` (optional): a count or a list of variant labels.
 *
 * @property ENTRIES
 * @type {Array<Object>}
 * @public
 */
export const ENTRIES = [
    {
        name: 'button',
        label: 'Button',
        group: 'Actions',
        status: 'stable',
        summary: 'AppUi::Button, every clickable action: seven variants, three sizes, icons, full width, and a busy state while an async action runs. Related buttons join in a button group or segmented control.',
        usedIn: [],
        demo: 'developer/demos/button',
        doc: 'app-ui-button.md',
        variants: ['default', 'primary', 'success', 'danger', 'danger-solid', 'link', 'ghost']
    },
    {
        name: 'dotted-add-button',
        label: 'Dotted add button',
        group: 'Actions',
        status: 'stable',
        summary: 'AppUi::DottedAddButton, the small round "+" next to lists of people, tags and watchers.',
        usedIn: [],
        demo: 'developer/demos/dotted-add-button',
        doc: 'app-ui-dotted-add-button.md'
    },
    {
        name: 'value-map-table',
        label: 'Value map table',
        group: 'Actions',
        status: 'experimental',
        summary: 'Workflow::ValueMapTable, the rows that turn a trigger value into the remote system\'s value for a connector action input.',
        usedIn: [{ label: 'Workflow editor', route: 'app.workflow' }],
        demo: 'developer/demos/value-map-table',
        doc: 'workflow-value-map-table.md'
    },
    {
        name: 'segmented',
        label: 'Segmented',
        group: 'Actions',
        status: 'stable',
        summary: 'AppUi::Segmented, a switch between two or more options, such as the Threads Project and People views.',
        usedIn: [],
        demo: 'developer/demos/segmented',
        doc: 'app-ui-segmented.md'
    },
    {
        name: 'quick-list',
        label: 'QuickList',
        group: 'Lists',
        status: 'stable',
        summary: 'A narrow list of records with search, sorting, grouping, selection and paging.',
        usedIn: [{ label: 'Ideas browser', route: 'app.projects' }],
        demo: 'developer/demos/quick-list',
        doc: 'quick-list.md'
    },
    {
        name: 'list-toolbar',
        label: 'ListToolbar',
        group: 'Lists',
        status: 'experimental',
        summary: 'AppUi::ListToolbar, the top of a list page box: search and actions in the header, bulk actions and the pager below.',
        usedIn: [{ label: 'Agents list', route: 'app.agent' }, { label: 'Workflows list', route: 'app.workflow' }],
        demo: 'developer/demos/list-page',
        doc: 'list-toolbar.md'
    },
    {
        name: 'data-table',
        label: 'DataTable',
        group: 'Lists',
        status: 'experimental',
        summary: 'AppUi::DataTable, the slim list table from column descriptors, with sorting, selection and row actions reported out.',
        usedIn: [{ label: 'Agents list', route: 'app.agent' }, { label: 'Workflows list', route: 'app.workflow' }],
        demo: 'developer/demos/data-table',
        doc: 'data-table.md'
    },
    {
        name: 'pager',
        label: 'Pager',
        group: 'Lists',
        status: 'experimental',
        summary: 'AppUi::Pager, the range text and previous/next buttons of a paged list, from an offset and whether more rows exist.',
        usedIn: [{ label: 'Agents list', route: 'app.agent' }, { label: 'Workflows list', route: 'app.workflow' }, { label: 'QuickList footer' }],
        demo: 'developer/demos/pager',
        doc: 'pager.md'
    },
    {
        name: 'ez-search',
        label: 'ezSearch',
        group: 'Search',
        status: 'stable',
        summary: 'Search bar and visual query builder, as EzSearch and the EzSearchCompact multi-row and linear layouts.',
        usedIn: [
            { label: 'Issues' },
            { label: 'Projects', route: 'app.projects' },
            { label: 'Ideas' },
            { label: 'Gantt' },
            { label: 'Task Board' }
        ],
        demo: 'developer/demos/ez-search',
        doc: 'ez-search.md',
        variants: 3
    },
    {
        name: 'form-fields',
        label: 'Form fields',
        group: 'Forms',
        status: 'stable',
        summary: 'The FormFields::* components every form is built from.',
        usedIn: [],
        demo: 'developer/demos/form-fields',
        doc: 'form-fields.md',
        variants: 10
    },
    {
        name: 'select',
        label: 'Select',
        group: 'Forms',
        status: 'stable',
        summary: 'AppUi::Select, the single and multiple searchable select every relate field, the header search and the project switcher render. Inside an AppUi::Modal it draws its list in the dialog.',
        usedIn: [
            { label: 'Global search' },
            { label: 'Sidebar project switcher' },
            { label: 'Form fields relate and multi-select' },
            { label: 'ezSearch builder Field, Operator and value lists' }
        ],
        demo: 'developer/demos/select',
        doc: 'select.md',
        variants: ['Single', 'Multiple']
    },
    {
        name: 'expression-editor',
        label: 'Expression editor',
        group: 'Forms',
        status: 'experimental',
        summary: 'Workflow::ExpressionEditor, one transform expression tree as nested nodes: typed values, fields, function calls, lists and objects, the error at its node, and a live preview against an editable sample.',
        usedIn: [],
        demo: 'developer/demos/expression-editor',
        doc: 'workflow-expression-editor.md'
    },
    {
        name: 'modal',
        label: 'Modal',
        group: 'Overlays',
        status: 'stable',
        summary: 'AppUi::Modal on the native dialog element: sizes, the danger tone as the confirm dialog, type-the-name, confirm handling and rendering in the top layer.',
        usedIn: [
            { label: 'Projects list', route: 'app.projects' }
        ],
        demo: 'developer/demos/modal',
        doc: 'modal.md'
    },
    {
        name: 'toast',
        label: 'Toast',
        group: 'Feedback',
        status: 'experimental',
        summary: 'AppUi::Toast, a brief floating message posted through the toasts service: ok, err or info, one action, auto-dismiss, shown above an open modal.',
        usedIn: [{ label: 'postToast callers and Mark all as read' }],
        demo: 'developer/demos/toast',
        doc: 'app-ui-toast.md',
        variants: ['ok', 'err', 'info']
    },
    {
        name: 'banner',
        label: 'Banner',
        group: 'Feedback',
        status: 'experimental',
        summary: 'AppUi::Banner, a floating message about an ongoing condition posted through the banners service: warn, info or err, up to two actions, one at a time.',
        usedIn: [{ label: 'Timezone prompt and the live reload prompt' }],
        demo: 'developer/demos/banner',
        doc: 'app-ui-banner.md',
        variants: ['warn', 'info', 'err']
    },
    {
        name: 'callout',
        label: 'Callout',
        group: 'Feedback',
        status: 'experimental',
        summary: 'AppUi::Callout, an inline message that belongs to a section: info, warning, danger or success, an optional title, actions and a dismiss button.',
        usedIn: [{ label: 'Screens move their .callout and .alert markup to it' }],
        demo: 'developer/demos/callout',
        doc: 'app-ui-callout.md',
        variants: ['info', 'warning', 'danger', 'success']
    },
    {
        name: 'dropdown',
        label: 'Dropdown',
        group: 'Menus',
        status: 'stable',
        summary: 'AppUi::Dropdown, a button that opens a menu of actions: an anchored popover that flips at the window edges and is never clipped by a scrolling parent.',
        usedIn: [{ label: 'ezSearch saved searches', route: 'app.projects' }],
        demo: 'developer/demos/dropdown',
        doc: 'dropdown.md'
    },
    {
        name: 'tabs',
        label: 'Tabs',
        group: 'Navigation',
        status: 'stable',
        summary: 'Tabs with their panes, keyboard and ARIA tabs, a row that scrolls at narrow widths; the active tab is an argument and a change is an event.',
        usedIn: [{ label: 'Component Library docs', route: 'app.developer.components' }],
        demo: 'developer/demos/tabs',
        doc: 'tabs.md'
    },
    {
        name: 'page-head',
        label: 'PageHead',
        group: 'Navigation',
        status: 'stable',
        summary: 'AppUi::PageHead, the title row of a page: the title, a meta line, the actions and a back button on phones.',
        usedIn: [],
        demo: 'developer/demos/page-head',
        doc: 'app-ui-page-head.md'
    },
    {
        name: 'split-view',
        label: 'SplitView',
        group: 'Navigation',
        status: 'stable',
        summary: 'AppUi::SplitView, side-by-side panes the user sizes: side panes collapse to a strip and resize on a keyboard-accessible divider, any pane expands until Restore or Esc, the layout is kept per page in the browser, and phones show one pane at a time.',
        usedIn: [],
        demo: 'developer/demos/split-view',
        doc: 'app-ui-split-view.md'
    },
    {
        name: 'box',
        label: 'Box',
        group: 'Display',
        status: 'stable',
        summary: 'AppUi::Box, the bordered card of a page section with a variant line: header, tools, body and footer blocks in six variants, collapsed, loading and error states.',
        usedIn: [],
        demo: 'developer/demos/box',
        doc: 'app-ui-box.md',
        variants: ['primary', 'default', 'info', 'success', 'warning', 'danger']
    },
    {
        name: 'calendar-month',
        label: 'Calendar::Month',
        group: 'Display',
        status: 'experimental',
        summary: 'AppUi::Calendar::Month, the month grid of the calendar: issues as bars from start to end that continue on the next week row, milestones on their due day, three lanes per day then "+N more" in a popover, and arrow-key navigation between days.',
        usedIn: [],
        demo: 'developer/demos/calendar-month',
        doc: 'app-ui-calendar-month.md'
    },
    {
        name: 'calendar-agenda',
        label: 'Calendar::Agenda',
        group: 'Display',
        status: 'experimental',
        summary: 'AppUi::Calendar::Agenda, the phone view of the calendar: one tappable row per event in date order with the day, "#N subject", status, assignee and dates; a multi-day issue is listed once, on its first day of the month.',
        usedIn: [],
        demo: 'developer/demos/calendar-agenda',
        doc: 'app-ui-calendar-agenda.md'
    },
    {
        name: 'calendar-time-grid',
        label: 'Calendar::TimeGrid',
        group: 'Display',
        status: 'experimental',
        summary: 'AppUi::Calendar::TimeGrid, the Week and Day views of the calendar: a 09:00 to 18:00 time grid with issues as blocks at their planned working hours (the planning the Gantt shows), one block per day, milestones and unplaced issues in an all-day row, overlapping blocks side by side.',
        usedIn: [],
        demo: 'developer/demos/calendar-time-grid',
        doc: 'app-ui-calendar-time-grid.md'
    },
    {
        name: 'stat-tile',
        label: 'StatTile',
        group: 'Display',
        status: 'experimental',
        summary: 'AppUi::StatTile, a number at a glance with an icon, a tone and an optional progress bar; replaces .info-box.',
        usedIn: [{ label: 'Project overview summary' }],
        demo: 'developer/demos/stat-tile',
        doc: 'app-ui-stat-tile.md',
        variants: ['accent', 'ok', 'warn', 'danger', 'info']
    },
    {
        name: 'empty-state',
        label: 'EmptyState',
        group: 'Display',
        status: 'stable',
        summary: 'AppUi::EmptyState, the message a list or box shows when there is nothing to show: an icon, the text and an inline action.',
        usedIn: [{ label: 'QuickList and DataTable empty states' }],
        demo: 'developer/demos/empty-state',
        doc: 'app-ui-empty-state.md'
    },
    {
        name: 'avatar',
        label: 'Avatar',
        group: 'Display',
        status: 'stable',
        summary: 'AppUi::Avatar, the round picture of a user, or the agent avatar for an agent.',
        usedIn: [],
        demo: 'developer/demos/avatar',
        doc: 'app-ui-avatar.md',
        variants: ['default', 'sm', 'xs']
    },
    {
        name: 'icon',
        label: 'Icon',
        group: 'Display',
        status: 'experimental',
        summary: 'AppUi::Icon, one icon from the Projects4Me line icon set (16px, currentColor), hidden from screen readers unless labelled.',
        usedIn: [],
        demo: 'developer/demos/icon',
        doc: 'app-ui-icon.md',
        variants: ['decorative', 'labelled', 'loading']
    },
    {
        name: 'status-label',
        label: 'Status',
        group: 'Display',
        status: 'stable',
        summary: 'AppUi::StatusLabel, an issue status as a badge: the translated name in the colour of the status.',
        usedIn: [],
        demo: 'developer/demos/status-label',
        doc: 'app-ui-status-label.md'
    },
    {
        name: 'tag',
        label: 'Tag',
        group: 'Display',
        status: 'stable',
        summary: 'AppUi::Tag, a tag in the Task Board look: variant or palette colour from text, optionally removable.',
        usedIn: [],
        demo: 'developer/demos/tag',
        doc: 'app-ui-tag.md',
        variants: ['default', 'primary', 'info', 'success', 'warning', 'danger']
    },
    {
        name: 'editor',
        label: 'Editor',
        group: 'Forms',
        status: 'experimental',
        summary: 'AppUi::Editor, the standard rich-text box: optional label, ACL, validation, mentions, #issue links and a read-only viewer.',
        usedIn: [
            { label: 'Issue create' },
            { label: 'Milestone quick-add' },
            { label: 'Issue details time logs' },
            { label: 'Conversation create' },
            { label: 'Edit thread modal' },
            { label: 'Comment edit' },
            { label: 'Message box' },
            { label: 'Idea create' },
            { label: 'Idea composer' },
            { label: 'Wiki create and edit' },
            { label: 'Project create' },
            { label: 'Agent role prompt' }
        ],
        demo: 'developer/demos/editor',
        doc: 'app-ui-editor.md',
        variants: ['bare', 'form field', 'mentions', 'markdown', 'read-only', 'disabled']
    },
    {
        name: 'side-panel',
        label: 'Side panel',
        group: 'Overlays',
        status: 'experimental',
        summary: 'AppUi::SidePanel, the surface beside a board, chart, list or calendar: floats over the right side, docks as a column when pinned, a peek bar and sheet on phones. Owns Esc, focus and the pin remembered per @pinKey; the caller fills the peek, header, body and footer blocks.',
        usedIn: [{ label: 'Issue quick view' }],
        demo: 'developer/demos/side-panel',
        doc: 'app-ui-side-panel.md',
        variants: ['floating', 'pinned', 'sheet']
    },
    {
        name: 'calendar-day-panel',
        label: 'Calendar::DayPanel',
        group: 'Overlays',
        status: 'experimental',
        summary: 'AppUi::Calendar::DayPanel, a day of the calendar in the side panel: previous / next day, the total, a filter, the segments Due today / Starts today / Ongoing and the events grouped by status. Only the list scrolls.',
        usedIn: [],
        demo: 'developer/demos/calendar-day-panel',
        doc: 'app-ui-calendar-day-panel.md',
        variants: ['day', 'loading', 'empty']
    },
    {
        name: 'issue-quick-view',
        label: 'Issue quick view',
        group: 'Overlays',
        status: 'experimental',
        summary: 'Issue::QuickView, an issue opened beside the board, gantt or list: fields edited in place with Undo, links, latest comments and a reply box. Floats, docks when pinned, a peek bar and sheet on phones.',
        usedIn: [{ label: 'Gantt' }],
        demo: 'developer/demos/issue-quick-view',
        doc: 'issue-quick-view.md',
        variants: ['floating', 'pinned', 'sheet', 'read only', 'deleted']
    },
    {
        name: 'issue-edit-sheet',
        label: 'Issue edit sheet',
        group: 'Overlays',
        status: 'experimental',
        summary: 'Issue::EditSheet, the issue edit popup: dates with shift buttons, status, assignee, milestone and an optional comment. A modal on desktop, a bottom sheet on phones; callers add sections in <:extra>.',
        usedIn: [{ label: 'Gantt' }],
        demo: 'developer/demos/issue-edit-sheet',
        doc: 'issue-edit-sheet.md',
        variants: ['all fields', 'dates only', 'error']
    },
    {
        name: 'issue-quick-create-modal',
        label: 'Issue quick create modal',
        group: 'Overlays',
        status: 'experimental',
        summary: 'Issue::QuickCreateModal, the Add Issue dialog: subject, description, type, status, priority and dates, with status, milestone and dates preset through @defaults. Saves through the caller and reports @onCreated.',
        usedIn: [{ label: 'Task board' }],
        demo: 'developer/demos/issue-quick-create-modal',
        doc: 'issue-quick-create-modal.md',
        variants: ['saves', 'error']
    },
    {
        name: 'issue-tooltip',
        label: 'Issue tooltip',
        group: 'Overlays',
        status: 'experimental',
        summary: 'Issue::Tooltip, the issue card shown on hover: number, status, priority, type, subject, assignee, dates, milestone, time, links and last modified. The Time row shows with @timeTotals, the Links section with @links. Used with the tooltip theme issue-tooltip.',
        usedIn: [{ label: 'Gantt' }],
        demo: 'developer/demos/issue-tooltip',
        doc: 'issue-tooltip.md',
        variants: ['full', 'without time', 'without links']
    }
];

/**
 * Looks up and groups the entries of the Developer Component Library.
 *
 * @class ComponentRegistry
 * @namespace Prometheus.Utils.Developer
 * @module Developer
 */
export class ComponentRegistry {

    /**
     * @method constructor
     * @param {Array<Object>} entries the entries, in display order
     * @public
     */
    constructor(entries = ENTRIES) {
        this.entries = entries;
    }

    /**
     * The first registered entry, or `null` when there is none.
     *
     * @property first
     * @type {Object|null}
     * @public
     */
    get first() {
        return this.entries[0] || null;
    }

    /**
     * The entry with the given name, or `null`.
     *
     * @method find
     * @param {string} name
     * @returns {Object|null}
     * @public
     */
    find(name) {
        return this.entries.find(entry => entry.name === name) || null;
    }

    /**
     * The entries whose label or summary contains `filter` (case-insensitive),
     * grouped in `GROUPS` order. Groups without entries are dropped; entries
     * in a group that is not in `GROUPS` come last, under their own group.
     *
     * @method grouped
     * @param {string} filter
     * @returns {Array<{group: string, entries: Array<Object>}>}
     * @public
     */
    grouped(filter = '') {
        let term = String(filter || '').trim().toLowerCase();
        let matches = this.entries.filter(entry => !term
            || String(entry.label || '').toLowerCase().includes(term)
            || String(entry.summary || '').toLowerCase().includes(term));

        let order = [...GROUPS];
        matches.forEach(entry => {
            if (!order.includes(entry.group)) {
                order.push(entry.group);
            }
        });

        return order
            .map(group => ({ group, entries: matches.filter(entry => entry.group === group) }))
            .filter(section => section.entries.length > 0);
    }
}

/**
 * The application's registry.
 *
 * @property registry
 * @type {ComponentRegistry}
 * @public
 */
export default new ComponentRegistry();
