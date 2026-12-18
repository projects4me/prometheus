# Sign in

> **Phase 4 spec, in force.** Canvas artboard `Signin`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `signin` (`/signin`): from `app/router.js` |
| Today | `app/templates/signin.hbs` (controller `controllers/signin.js`; `FormFields::FieldText`, `AppUi::Language`, `AppUi::Button`) |
| Page pattern | plain (no shell) |
| Change | restyle · layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/sign-in-desktop.png) | ![Phone](img/sign-in-phone.png) |

## Purpose
Sign in with email and password, or go to the forgot-password step.

## Regions
1. **Brand**: 56px logo and "Projects4Me", centred above the card. Two decorative rings (`.auth-page__pulse`, `aria-hidden`) pulse behind the logo: CSS only, `transform: scale()` and `opacity` on `::before`/`::after`, cycle `--p4m-duration-pulse` (2.4s), second ring delayed by half. Under `prefers-reduced-motion: reduce` they are not shown. The 56px box is reserved, so the layout never shifts.
2. **Card** ([Box](../../components/box.md) → `AppUi::Box`, no header), 420px max wide, centred:
   1. Title "Sign in" and the subtitle "Projects, issues, docs and agents in one place."
   2. Error [Callout](../../components/callout-and-alert.md) (danger), shown only after a failed attempt.
   3. Email ([Text field](../../components/text-field.md) → `FormFields::FieldText` `@type="email"`, required).
   4. Password (`FormFields::FieldText` `@type="password"`, required).
   5. Remember me ([Date, checkbox, switch, upload, search](../../components/date-checkbox-switch-upload-search.md)
      → `FormFields::FieldCheckbox`) on the left. The "Forgot password?" link is on the right.
   6. "Sign in" primary [Button](../../components/button.md), full width.
   7. Language select (`AppUi::Language`), small, under the button.
3. **Footer line**: "© \<year\> Projects4Me", muted and centred.

## Data
- Submits through `ember-simple-auth` (the `session` service) as today: `submitSignin` in `controllers/signin.js`.
- Remember me is kept in `localStorage` `remember_me`, as today.
- Language: `preferredLanguage` / `updateLanguage`, as today.
- Nothing else is loaded.

## Interactions
- Enter in either field submits. "Sign in" stays disabled until both fields have a value (today's
  `canSubmitSignIn`).
- While submitting, the button reads "Signing in…" with a spinner and both fields are read-only.
- On success, go to the route the user first asked for, or `app.index`.
- On failure, show the danger callout with the error from the server:
  - `invalid_grant` → "That email and password don't match. Try again or reset your password."
  - `account_inactive` / `resourceLocked` → today's texts.
  - Focus moves to the password field and its value is cleared.
- "Forgot password?" opens the [Reset password](reset-password.md) step. Today this is the `forgetPassword`
  toggle on the same route.
- When the session has expired, the callout is info and uses `views.signin.sessionExpired`.

## States
- **Normal**: empty fields, or the email remembered by the browser.
- **Empty submit**: inline field errors "Enter your email." and "Enter your password.", and focus on the first
  invalid field.
- **Loading**: busy button, fields read-only.
- **Error**: the danger callout above the fields.
- **Session expired**: the info callout.

## Phone and tablet
- The card takes the full width with a 16px gutter. The top margin shrinks from 72px to 24px.
- Language and "Forgot password?" stack when there is no room.
- Inputs and the button are 44px tall.
- No split layout on any width. Today the marketing column (`app-updates`) is already hidden below 992px.

## Edge cases
- **Long email**: the input scrolls its text horizontally and never widens the card.
- **Password managers**: keep `autocomplete="email"` and `autocomplete="current-password"`, and real `<form>`
  submit.
- **Translated texts**: the subtitle and links wrap; the button text never truncates.

## Change from today
- The two-column layout goes. The left marketing column ("The complete workspace to manage your projects" plus
  an image) is removed, and the card is centred alone. This is a visual change, not a feature.
- The logo image plus HTML title becomes a brand row. The error text moves from `login-box-msg` into a danger
  callout.
- Inputs get visible labels instead of placeholder-only fields with glyphicons.
- **Gap**: the canvas has no Remember me checkbox and no Language select. Both exist today and must stay.

**Built (aprom-5166).** `signin.hbs` is now the centred card (`AppUi::Box` plus `.auth-page` in
`pages/setting-misc/sign-in.scss`). The left marketing column, `login-box*`, `login-logo`, `login-container` and
`app-updates` are gone, as are the Bootstrap `row`/`col-*`, `form-group`, `has-feedback`, `glyphicon`, `checkbox icheck`,
`btn-block`/`btn-flat` and `text-center`/`text-right` uses in this template. The email and password inputs are
`FormFields::FieldText` with labels and the `data-signin-email` / `data-signin-password` hooks (no `#email` /
`#password` ids). Remember me and the Language select stay. Failed sign-in still posts the existing error toast; the
danger callout shows the controller's `errorMessage`. Not yet built: the "Signing in…" busy state and the
expired-session info callout. `login-box*`, `login-logo`, `login-container` and `app-updates` have no use left in
`app/`; `compat-classes.mjs` and `legacy/` were not edited.

## New (needs its own issue)
None.
