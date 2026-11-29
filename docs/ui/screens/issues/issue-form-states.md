# Issue form: validation, errors and masks

> **Proposed (Phase 4), not yet in force.** Canvas artboard `IssueFormStates`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | none: a reference artboard for [New issue](issue-create.md) (`app.project.issue.create`) and [Edit issue](issue-edit.md) (`app.project.issue.edit`), not a page of its own |
| Today | `app/templates/app/project/issue/create.hbs` with `FormFields::FieldText` / `FieldRelate` / `FieldDate` (`@validate` + `@message`), `FormFields::ValidationMessages::Failure` / `Success`, the `apply-mask` modifier, and `IntervalSelector` for time |
| Page pattern | form (seven numbered steps, each in its own box) |
| Change | restyle (behaviour rules; see New for what the app lacks) |

| Desktop | Phone |
|---|---|
| ![Desktop](img/issue-form-states-desktop.png) | ![Phone](img/issue-form-states-phone.png) |

## Purpose
Fix how the issue form behaves when input is wrong, from typing to a saved record. The rules apply to every form in
the app; the issue form is the worked example. Each numbered step below is one box on the artboard and one rule to
implement.

## Regions
The artboard is a page head, an intro callout, and seven boxes in a two-column grid (one column under 1180px). The
boxes illustrate states of the real form; they are not a screen to build. Components:
[Text field](../../components/text-field.md) (`FormFields::FieldText`),
[Masked input](../../components/masked-input.md) (`FormFields::FieldText @mask`),
[Select and relate fields](../../components/select-and-relate-fields.md) (`FormFields::FieldRelate`),
[Date](../../components/date-checkbox-switch-upload-search.md) (`FormFields::FieldDate`),
[Callout](../../components/callout-and-alert.md), [Toast](../../components/toast.md) (`AppUi::Toast`),
[Button](../../components/button.md) (`AppUi::Button`).

### Field anatomy (all steps)
- Label above the input; required fields add `*` after the label. Help is an ⓘ tooltip on the label (`@info`), never
  text under the field.
- The counter (`n/255`) sits at the right end of the label row.
- Under every input there is a **reserved message line** (one line high, grows only if the message wraps). It holds,
  in order of priority: the error (danger colour, warning-triangle icon), a mask readback (success colour, check
  icon), or a hint (muted). Because the line is always reserved, a message appearing never moves the fields below.
- An input in error gets the danger border; nothing else on the field changes colour.

### 1. While typing
- Nothing turns red while the user types, even if the current value is invalid.
- The character counter appears near the limit and counts the value (canvas: 198/255). The limit is hard
  (`maxlength`).
- A masked field shows its pattern faintly behind the typed characters: typed "01h 3" over the pattern "00h 00m"
  shows "01h 3" in text colour and "0m" faintly. A hint ("Hours and minutes") sits on the message line.

### 2. After leaving a field
- A field is validated when it loses focus (blur), not before; after the first blur it re-validates on every change,
  so the message clears as soon as the value is fixed.
- Messages are short and say what to do: "Enter a subject.", "End date must be on or after the start date."
- Cross-field rules (end ≥ start) put the message on the field that was changed last; the other field stays
  neutral.

### 3. Rejected by a mask
- Pattern masks: `0` = digit, `a` = letter, `*` = any; other characters in the pattern are fixed and typed for the
  user. The issue form uses `00h 00m` for Time spent and Estimate.
- A character that does not fit is **not added**, the field shakes once (respecting reduced motion), and the message
  line says why: "Only numbers here. “x” was not added." The message clears on the next valid character.
- Range checks run per segment: "02h 75m" → "Minutes go up to 59." (the value is kept so the user can correct it).
- A complete valid value shows a readback on the message line in words: "02h 45m" → "2 hours 45 minutes".
- The field saves the unmasked value (hours and minutes as numbers for the `timelog`), and shows the masked one.
- Dates are never masked: they use the native date field.

### 4. Save with errors
- Save validates every field at once, including ones never focused.
- A danger callout appears at the top of the form: "<n> fields need attention" and a list with one line per problem,
  "<Field>: <message>", each field name a link that focuses that field.
- Focus moves to the first field in error (in form order).
- Each field shows its own message as in step 2; fixing a field removes its message and its line in the summary;
  the summary goes when the list is empty.
- The canvas example: Subject (enter a subject), Type (pick a type, `FieldRelate` placeholder "Pick a type"), End
  date (on or after the start date).

### 5. The server says no
- Errors only the server can know (a closed milestone, a permission change, a conflict) show in the same summary
  callout, in plain words, with what to do next: "Couldn't save: <name> closed the milestone <milestone> 2 minutes
  ago. Pick another milestone and save again." The field it concerns also gets its message ("This milestone is
  closed.").
- Server field errors map to fields through `data-field` (`issue.milestone` etc.); anything that does not map stays
  in the summary only.
- If the server can't be reached, nothing in the form changes: a sticky error toast says "Couldn't reach the server.
  Your changes are kept." with Retry (re-sends the same save).
- Nothing typed is ever cleared by an error.

### 6. Saving
- While the request is in flight the primary button shows a spinner and "Saving…", and every control in the form,
  including Cancel, is disabled, so a second click can't send twice (`AppUi::Button @disableOnSuccess` today covers
  only the button).

### 7. Saved
- Success is a toast ("Issue #N saved." with View; on create "Issue #N created."), then the page goes to the issue.
- Field messages never say "success"; the mask readback in step 3 is the only positive message under a field.

## Data
No data of its own. Validation rules come from the controller's `validateField('issueCreate', …)` and the
`message.issueCreate.<field>` map as today; server errors come from the save's error response through
`services/error-manager.js`.

## Interactions
- Summary links: click or Enter focuses the field and scrolls it into view below the sticky header.
- Esc inside a field does not clear errors.
- Keyboard: Tab order is form order; the summary is announced (`role="alert"`) when it appears.

## States
The seven steps above are the states. Loading and empty states belong to [New issue](issue-create.md) and
[Edit issue](issue-edit.md).

## Phone and tablet
- The artboard itself drops to one column under 1180px.
- In the real form on phones: the summary callout sits at the top of the form; tapping a link scrolls the field above
  the fixed bottom action bar; the error toast sits above the bar. Inputs are 44px tall.

## Edge cases
- **Long label and long message in a narrow column:** both wrap; the input keeps its height.
- **Very long value:** the input scrolls its text; it never grows wider than its column (canvas step 1).
- **Paste into a masked field:** characters that fit are kept in order; the first rejected character is named in the
  message.
- **Many errors:** the summary lists all of them; it never truncates.
- **Server message without a field:** shown only in the summary.

## Change from today
- Today the failure message (`ValidationMessages::Failure`, exclamation-circle) appears after the first focusout; that
  timing stays. The reserved message line is new layout (today the message pushes content down).
- Today success messages (`ValidationMessages::Success`, check-circle) can show under fields; under the new rule
  fields never show "success", only the mask readback.
- Today `apply-mask` is a character-class filter (`alpha`, `alphanumeric`, `email`) that silently drops characters;
  the new mask rejects with a message. The class filters keep working.
- Today time is entered with `IntervalSelector` (separate days/hours/minutes); the issue form and Log time use the
  `00h 00m` mask instead.
- Today save errors and success use the messenger library; they become `AppUi::Toast` and the summary callout.

## New (needs its own issue)
- Pattern masks with a faint pattern, rejection message, range check and readback (`FormFields::FieldText @mask`
  pattern syntax): not in the app today.
- Error summary callout with field links and focus to the first error: not in the app today.
- Reserved message line under every field: not in the app today.
- Disabling the whole form while saving: not in the app today (only the save button).
- Mapping server field errors to fields by `data-field`: not in the app today.
