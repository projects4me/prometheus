# Components

> **Phase 4 spec, in force.** One page per card of the canvas Component Library. Each names the real Prometheus component(s), checked against `app/components/` on `dev` (✓), and marks what is new.

Build screens only from these. If a screen needs something none of them does, ask before building (design system §2, "Reuse first").

## Foundations

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Colour](colour.md) | `app/styles/settings/tokens.scss` | Restyle + new options |
| [Type, spacing, radius](type-spacing-radius.md) | `tokens` | Restyle + new options |
| [Layers and breakpoints](layers-and-breakpoints.md) | `tokens` | Restyle + new options |
| [Icon](icon.md) | `AppUi::Icon` | Restyle |

## Actions

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Button](button.md) | `AppUi::Button`, `.btn` | Restyle + new options |
| [Button group and segmented control](button-group-and-segmented-control.md) | `.btn-group`, `.seg` | Restyle |
| [Dropdown](dropdown.md) | `AppUi::Dropdown` | Restyle |
| [Dotted add button](dotted-add-button.md) | `AppUi::DottedAddButton` | Restyle |
| [Segmented](segmented.md) | `AppUi::Segmented` | New |
| [Blocked-by label](blocked-by-label.md) | `Issue::BlockedByLabel`, `Issue::BlockedByTag` | Restyle |
| [Interval selector](interval-selector.md) | `IntervalSelector` | Keep |

## Inputs

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Expression editor](expression-editor.md) | `Workflow::ExpressionEditor`, `Workflow::ExpressionNode`, `Workflow::ExpressionPreview` | New (editor and node built; preview to come) |
| [Text field](text-field.md) | `FormFields::FieldText` | Restyle |
| [Language select](language.md) | `AppUi::Language` | None |
| [Masked input](masked-input.md) | `FormFields::FieldText @mask` | Restyle |
| [Text area](text-area.md) | `FormFields::FieldTextArea` | Restyle + new options |
| [Select and relate fields](select-and-relate-fields.md) | `AppUi::Select`, `FieldRelate`, `FieldRelateMulti`, `FieldMultiSelect` | Restyle |
| [Date, checkbox, switch, upload, search](date-checkbox-switch-upload-search.md) | `FieldDate`, `FieldDayMonth`, `FieldCheckbox`, `FieldSwitch`, `FieldUpload`, `FieldSearch` | Restyle |
| [Rich text editor](rich-text-editor.md) | `AppUi::Editor` | Restyle |
| [Inline editable](inline-editable.md) | `AppUi::InlineEditable` | Restyle |
| [Search and filters](search-and-filters.md) | `EzSearch`, `EzSearchCompact`, `SavedSearch::CompactBar` | Restyle |

## Display

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Box](box.md) | `AppUi::Box` | Restyle |
| [Status, tags, labels and priority](status-tags-labels-and-priority.md) | `AppUi::StatusLabel`, `AppUi::Tag`, `.label`, `.badge`, `AppUi::PriorityIcon`, `AppUi::AttachmentIcon` | Restyle |
| [Avatar and user chip](avatar-and-user-chip.md) | `AppUi::Avatar`, `AppUi::UserChip` | Restyle |
| [Stat tile, progress, chart](stat-tile-progress-chart.md) | `.info-box`, `.progress`, `Charts::OpenClosedChart` | Restyle |
| [Key–value list, timeline, accordion, milestone](key-value-list-timeline-accordion-milestone.md) | `.kv`, `AppUi::Timeline`, `AppUi::Accordion`, `AppUi::MilestoneOverview` | Restyle |

## Lists

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Data table](data-table.md) | `AppUi::DataTable` | Restyle + new options |
| [List toolbar and pager](list-toolbar-and-pager.md) | `AppUi::ListToolbar`, `AppUi::Pager` | Restyle |
| [Quick list](quick-list.md) | `QuickList`, `QuickList::Item` | Restyle |

## Feedback

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Toast](toast.md) | `AppUi::Toast` | New component |
| [Banner](banner.md) | `AppUi::Banner` | New component |
| [Callout and alert](callout-and-alert.md) | `AppUi::Callout` (legacy `.callout`, `.alert` until screens move) | Restyle |
| [Empty, error and loading](empty-error-and-loading.md) | `AppUi::EmptyState`, `QuickList @error`, `AppUi::Loader`, `AppUi::Skeleton::*` | Restyle |

## Overlays

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Modal](modal.md) | `AppUi::Modal` | Restyle + new options |
| [Confirm dialog](confirm-dialog.md) | `AppUi::Modal @tone=danger` | New component |
| [Large modal and bottom sheet](large-modal-and-bottom-sheet.md) | `AppUi::Modal @size=lg`, `Issue::EditSheet` | Restyle |
| [Tooltip](tooltip.md) | `{{tooltip}} modifier (tippy, theme p4m)` | Restyle |
| [Side panel](side-panel.md) | `AppUi::SidePanel` (extracted from `Issue::QuickView`) | New component |

## Navigation

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Header](header.md) | `AppLayouts::ApplicationHeader`, `AppLayouts::ProjectSwitcher` | Restyle |
| [Sidebar](sidebar.md) | `AppLayouts::ApplicationSidebar`, `AppUi::NavBar` | Restyle |
| [Page head](page-head.md) | `AppUi::PageHead`, `AppLayouts::ApplicationContent` (page container) | New component |
| [Settings sub-navigation](settings-nav.md) | `app/templates/app/settings.hbs` | Restyle |
| [Tabs and breadcrumb](tabs-and-breadcrumb.md) | `AppUi::Tabs`, `.breadcrumb` | Restyle |
| [Split view](split-view.md) | `AppUi::SplitView` | New component |

## Domain

| Card | Prometheus component(s) | Phase 4 change |
|---|---|---|
| [Task board card](task-board-card.md) | `AppUi::TaskBoard::Milestones (card)` | Restyle + new options |
| [Task board Move](task-board-move-issue.md) | `AppUi::TaskBoard::MoveIssue` | None (documented) |
| [Issue quick create modal](issue-quick-create-modal.md) | `Issue::QuickCreateModal` | None (extracted as-is) |
| [Issue tooltip](issue-tooltip.md) | `Issue::Tooltip` | None (extracted as-is) |
| [Issue quick view](issue-quick-view.md) | `Issue::QuickView (generalises GanttChart::IssueDetailsPanel)` | New component |
| [Gantt bar](gantt-bar.md) | `AppUi::GanttChart::GanttBar` | Restyle |
| [Calendar month grid](calendar-month.md) | `AppUi::Calendar::Month` | New component |
| [Calendar day panel](calendar-day-panel.md) | `AppUi::Calendar::DayPanel` | New component |
| [Calendar agenda list](calendar-agenda.md) | `AppUi::Calendar::Agenda` | New component |
| [Calendar week and day grid](calendar-time-grid.md) | `AppUi::Calendar::TimeGrid` | New component |
| [Comment](comment.md) | `ConversationUi::CommentItem` | Restyle |
| [Tags editor](tags-editor.md) | `Tags::EditModal`, `Tags::RenamePanel` | Restyle |

## Still without a page

Screens use these and the canvas library has no card for them. Write the page when the component's issue lands (rule R6):

- A log / preformatted JSON viewer (workflow run).
- The feature components of ideas and threads (`Idea::*`, `Conversation::*`, `ConversationUi::*`).

The gaps and new features per screen are in each screen spec ("Change from today", "New (needs its own issue)").
