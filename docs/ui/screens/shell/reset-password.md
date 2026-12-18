# Reset password

> **Phase 4 spec, in force.** Canvas artboard `ResetPassword`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | Request step: `signin` (`/signin`) with the `forgetPassword` state of `controllers/signin.js`. Set step: `reset-password` (`/reset-password?token=…`). Both from `app/router.js` |
| Today | Request: the `forgetPassword` block in `app/templates/signin.hbs`. Set: `app/templates/reset-password.hbs` (route `routes/reset-password.js` validates the token) |
| Page pattern | plain (no shell) |
| Change | restyle |

| Desktop | Phone |
|---|---|
| ![Desktop](img/reset-password-desktop.png) | ![Phone](img/reset-password-phone.png) |

## Purpose
Ask for a reset link by email. Then, from the emailed link, choose a new password.

## Regions
Both steps use the same card as [Sign in](sign-in.md): the brand row (with the logo pulse), a
[Box](../../components/box.md) (`AppUi::Box`, no header) 420px max wide, and a footer line.

**Request step (the artboard)**
1. Title "Reset your password" and the subtitle "We'll email you a link to choose a new one."
2. Email ([Text field](../../components/text-field.md) → `FormFields::FieldText` `@type="email"` `@mask="email"`,
   required).
3. "Send reset link" primary [Button](../../components/button.md), full width.
4. Footer link "Back to sign in".

**Set step (no artboard; same card)**
1. Title "Choose a new password" and the subtitle "Enter it twice."
2. New password and Confirm password (`FormFields::FieldText` `@type="password"`, validated together as today's
   `resetPassword` rules).
3. "Change password" primary button, full width. "Back to sign in" link.

## Data
- Request: `sendPasswordResetLink` in `controllers/signin.js`, as today.
- Set: `routes/reset-password.js` checks the token first (`GET /api/v<version>/resetpassword?token=…&validateTokenType=reset`)
  and sends an invalid token to `signin`. Then `updateUserPassword` in `controllers/reset-password.js` saves.

## Interactions
- Request:
  - Enter or the button sends. The button reads "Sending…" with a spinner, and the field is disabled.
  - On success the form is replaced by a success [Callout](../../components/callout-and-alert.md): "If that
    address has an account, a reset link is on its way. It expires in 30 minutes." Under it is a "Back to sign
    in" button.
  - On failure a danger callout reads "We couldn't send the email. Try again in a minute." and the form stays
    filled.
  - "Back to sign in" goes back to the sign-in form. Today this flips `forgetPassword`.
- Set:
  - On success, go to `signin` and show the success message (today's Messenger text
    `views.signin.resetPassword.success`, as a [Toast](../../components/toast.md) in Phase 4).
  - On failure, a danger callout in the card.
  - An invalid or expired token goes to `signin` with an info callout: "That reset link has expired. Ask for a
    new one."

## States
- **Normal**: the empty form.
- **Loading**: busy button, disabled field.
- **Sent** (the artboard's empty variant): the success callout and "Back to sign in".
- **Error**: the danger callout above the field.
- **Set step validation**: inline errors on the password fields (too short, don't match).

## Phone and tablet
- The card is full width with a 16px gutter and a 24px top margin.
- Controls are 44px tall.

## Edge cases
- **Long email**: scrolls inside the input and never widens the card.
- **Email enumeration**: the success text must not say whether the address exists. Today's text "Reset link has
  been sent to your email address" implies it does; use the canvas text.
- **The "30 minutes" in the success text**: it must match Gaia's token lifetime. Read it from config, or drop
  the sentence if the lifetime isn't known.

## Change from today
- The request step leaves the sign-in card's image header (`forgot-password.png`) and becomes its own titled card.
  It stays a state of the `signin` route; no new route.
- Success and error today are Messenger posts. They become callouts in the card.
- The set step loses the image header (`reset-password.png`) and the left marketing column.
- **Gap**: the canvas only draws the request step. The set step (`reset-password` route: new password, confirm,
  token check) must stay, built from the same card as described above.

**Built (aprom-5166).** Both steps use the sign-in card (`AppUi::Box`, `.auth-page`). The request step is still the
`forgetPassword` state of `signin`; the set step is `reset-password.hbs`. Success and failure still use the Messenger
posts from the controllers; the success and error callouts and the "Sending…" state are not built yet.
The expired-link info callout is built (aprom-5236): the request step opens with it.

## New (needs its own issue)
None.
