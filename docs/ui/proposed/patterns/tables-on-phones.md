# Tables at narrow widths

> **Proposed (Phase 4), not yet in force.** Components: [Data table](../components/data-table.md),
> [List toolbar and pager](../components/list-toolbar-and-pager.md), [Quick list](../components/quick-list.md).

| Desktop | Phone |
|---|---|
| ![Issue list](../screens/issues/img/issue-list-desktop.png) | ![Issue list on a phone](../screens/issues/img/issue-list-phone.png) |

## Column roles

Every `AppUi::DataTable` column descriptor gets a role:

| Role | Meaning | Narrow behaviour |
|---|---|---|
| `main` | The record's name or subject (one per table) | Wraps (min 220px); becomes the card title on phones |
| default | Short facts (status, assignee, dates, counts) | Never wraps |
| `opt` | Optional facts (priority, type, milestone) | Never wraps; on phone cards they join the compact meta line. Some screen specs use this role name |
| `lo` | Useful but secondary (created, updated, estimate) | Hidden when the **table's container** is ≤980px (container query) |
| `end` | Row actions (kebab menu) | Right-aligned; top-right of the card on phones |

Fold the record number into the main cell (`#4752 Subject`) rather than spending a column on it. Names become
avatar-only (with a tooltip) when the container is narrow.

## Behaviour by width

1. **Container ≤980px:** `lo` columns hide. Nothing else changes.
2. **Still too wide:** the table scrolls sideways inside its card, with the main column sticky on the left. This is
   the last resort and should not happen at desktop width on any spec'd screen (the canvas check reports a table
   that scrolls sideways at 1440px as a defect).
3. **≤600px:** rows become stacked cards:
   - checkbox on the left, actions (kebab) top-right;
   - the main column as the title (wraps), then the remaining columns as label/value pairs or a compact meta line;
   - group headings and the selected row span the full width;
   - the header row is replaced by a sort control in the toolbar.

## Toolbar and pager

- The list toolbar (search, filter chips, saved searches, actions) wraps; chips wrap onto more lines rather than
  scrolling.
- With rows selected, the selection bar replaces the toolbar's actions ("3 selected · Move · Delete · Clear").
- The pager shows the range and ‹ › buttons ("1–20 of 20+", asking Gaia for limit + 1), at the bottom of the card;
  on phones only ‹ › and the range.
