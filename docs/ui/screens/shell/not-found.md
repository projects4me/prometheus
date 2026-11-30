# Page not found

> **Phase 4 spec, in force.** Canvas artboard `NotFound`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.error` substate with status 404 (inside the shell); the catch-all `not-found` (`/*path`) first retries the URL in lower case: both from `app/router.js` |
| Today | `app/templates/app/error.hbs` → `components/errors/404.hbs` (`controllers/app/error.js` picks `errors/<statusCode>`, default 404); `app/templates/not-found.hbs` is empty (`routes/not-found.js` redirects) |
| Page pattern | plain message inside the shell |
| Change | restyle |

| Desktop | Phone |
|---|---|
| ![Desktop](img/not-found-desktop.png) | ![Phone](img/not-found-phone.png) |

## Purpose
Tell the user the page or record doesn't exist, and give a way on.

## Regions
1. **Shell**: the header and sidebar as on every page ([Header and navigation](shell.md)). The breadcrumb reads
   "Not found". The project switcher shows the current project, or "Select a project".
2. **Message block**, centred, 520px max:
   - "404" large and faint.
   - Title "We couldn't find that page".
   - Text: when the URL names a record, "\<Record\> \<id\> doesn't exist, or it was deleted. Check the link or search
     for it." Otherwise "Check the link or search for it."
3. **Actions**: "Go to dashboard" (primary [Button](../../components/button.md), `app.index`). "Search issues"
   (a button with a search icon) goes to `app.project.issue.index` when a project is selected; otherwise it
   focuses the global search.

## Data
None. The record name comes from the failed transition: the route's model hook rejects with a 404, and
`controllers/app/error.js` gets `model.statusCode`. Pass the route name and parameter along so the text can name
the record (for example `issue_number`).

## Interactions
- The buttons as above. The browser Back button works, because the error substate does not replace history.

## States
- One state. The same component renders 403 ([Access denied](access-denied.md)) and 500 with their own texts.
  500: "Something went wrong on our side", with a Retry button that re-runs the transition.

## Phone and tablet
- The block takes the full width with a 16px gutter, and the actions wrap and centre.
- The code size drops from 64px to 48px. Buttons are 44px tall.

## Edge cases
- **Long record names or ids**: the text wraps anywhere (`overflow-wrap: anywhere`).
- **Mixed-case URLs**: keep today's `not-found` route behaviour. It retries the lower-case URL before showing 404.
- **Signed out**: unauthenticated users are sent to `signin` by the session, never shown this page.

## Change from today
- Built (aprom-5167): `Errors::404` and `Errors::500` render `AppUi::ErrorPage` with a "Go to dashboard" button.
  Not built yet: the record-naming text, "Search issues" and the 500 Retry button.
- AdminLTE `error-page` (`headline text-warning`, warning icon, "Oops! Page not found", "Return to home page")
  becomes the centred block with a specific text and two buttons.
- The 500 component (`components/errors/500.hbs`) gets the same layout plus Retry.

## New (needs its own issue)
None. Naming the record in the text needs the failed route's name and parameter passed to the error substate;
that is part of this screen's issue.
