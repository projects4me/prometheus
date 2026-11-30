# Access denied

> **Phase 4 spec, in force.** Canvas artboard `AccessDenied`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.access-denied` (`/app/access-denied`), and `app.error` with status 403: from `app/router.js` |
| Today | `app/templates/app/access-denied.hbs` (empty file: the page renders blank); `components/errors/403.hbs` for 403 errors via `app/templates/app/error.hbs`. Redirects to `app.access-denied` come from `routes/app/settings.js`, `routes/app/settings/index.js`, `routes/app/developer.js`, `routes/app/workflow/page.js` and `services/error-manager.js` |
| Page pattern | plain message inside the shell |
| Change | restyle (and fills today's blank page) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/access-denied-desktop.png) | ![Phone](img/access-denied-phone.png) |

## Purpose
Say which page the user can't open and why, and how to get access.

## Regions
1. **Shell** ([Header and navigation](shell.md)). The breadcrumb shows the path that was refused (for example
   "Settings / Roles").
2. **Message block**, centred, 520px max:
   - "403" large and faint.
   - Title "You don't have access to this page".
   - Text: "Your role (\<role names\>) can't open \<page\>. Ask a project manager to change your role."
3. **Actions**: "Go back" (a [Button](../../components/button.md) with a left icon; history back, or `app.index`
   when there is no history) and "Ask for access" (primary, mail icon).

## Data
- Role names: from `services/current-user.js` (the user's roles, as `services/acl.js` reads them). No new query.
- Page name: the route the user was refused. The redirecting routes pass it as a query param (for example
  `?from=app.role`), and the label comes from `services/breadcrumb.js`.

## Interactions
- "Go back" as above.
- "Ask for access" has no backend today (see New). Until that exists, hide the button. Don't show a button that
  does nothing.

## States
- One state. Without a `from` param, the text reads "Your role can't open this page."

## Phone and tablet
- Full width with a 16px gutter. Actions wrap and centre. Buttons are 44px tall.

## Edge cases
- **Many roles or long role names**: list them comma-separated; the text wraps anywhere.
- **Signed-out users** never reach this page; the session sends them to `signin`.
- **Role changed while on the page**: the page doesn't re-check. "Go back" retries the original route.

## Change from today
- Built (aprom-5167): `app/templates/app/access-denied.hbs` renders `Errors::403` (`AppUi::ErrorPage` with a "Go back" button),
  so the page is no longer blank. Not built yet: role names, the `from` param and the page name in the text.
- Today `app.access-denied` renders an empty template inside the shell, so the user sees a blank content area.
  It gets the message block. The 403 error component (`Errors::403`, "Forbidden") uses the same block.
- Redirects add the `from` query param so the page can be named.

## New (needs its own issue)
- **"Ask for access"**: not in the app today. It needs a Gaia endpoint or notification type that tells the
  project managers or admins; until then the button is hidden.
