## Overview

`AppUi::PageHead` is the title row at the top of a page, inside the page container: the title (it wraps, never cuts off), an optional meta line under it, and the page's actions on the right. On phones (600px and below) the actions stay on the title row, right-aligned at their natural width; they share the row only when the whole title (and meta line) fits beside them unwrapped. A longer title takes the full row and the actions wrap to the next line, still right-aligned and not stretched, so they never squeeze it. A back button to `@backRoute` also shows before the title. Extra attributes go on the outer `header` element.

Project pages render no header, breadcrumb or page frame of their own beyond the page head: the shell provides them.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| @title | String | none | The page title, already translated. The `title` block replaces it |
| @meta | String | none | A one-line meta text under the title. The `meta` block replaces it |
| @backRoute | String | none | The route the phone back button opens. No back button without it |
| @backModels | Array | [] | The models of the back route. The back button hides while one of them is null or undefined |
| @backLabel | String | Back | The accessible name of the back button, already translated |

## Blocks

- title: rich title content, such as a record number with its name, in place of `@title`.
- meta: the meta line, such as counts, dates or a status, in place of `@meta`.
- actions: the page's buttons and menus (`AppUi::Button`, `AppUi::Dropdown`).

## Events

| Callback | Payload |
|---|---|
| none | none |

## Do and Avoid

- Use one page head per page, as the first thing in the page.
- Pass translated text; let long titles wrap.
- Give detail, create and edit pages a `@backRoute` to their list, so phones can go back.
- Avoid a `content-header` section or a hand-written `h1` row in new pages.
- Avoid putting filters or tabs in the actions block: they belong to the list toolbar or the tabs.
