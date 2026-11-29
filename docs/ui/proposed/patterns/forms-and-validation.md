# Forms and validation

> **Proposed (Phase 4), not yet in force.** Components: [Text field](../components/text-field.md),
> [Masked input](../components/masked-input.md), [Text area](../components/text-area.md),
> [Select and relate fields](../components/select-and-relate-fields.md),
> [Date, checkbox, switch, upload, search](../components/date-checkbox-switch-upload-search.md),
> [Rich text editor](../components/rich-text-editor.md), [Inline editable](../components/inline-editable.md).
> Screen with every state: [Issue form states](../screens/issues/issue-form-states.md).

![Issue form states](../screens/issues/img/issue-form-states-desktop.png)

## Layout

- Forms use `page narrow` (1040px): the form card(s) in the main column, side cards (people, parent) beside it,
  stacked below at ≤1180px.
- Group fields in sections with a heading when a form has more than about eight fields.
- Two fields per row only when they are a pair (start / end, estimate / spent); one per row otherwise; always one
  per row at ≤600px.
- **Actions** (primary Save/Create, secondary Cancel) sit in a sticky bar at the bottom of the form card; on phones
  the bar is fixed to the bottom of the screen. Create and edit share one template.

## Fields

- `FormFields::*` only. A select is `FormFields::FieldRelate` (`@relateType`), never a bare select.
- Label above the field, in text colour, 13px/500; required marked with `*` (and `aria-required`).
- **Help is an info icon next to the label with a tooltip.** Never helper text or explanations under the field.
- A length limit shows as a counter at the right end of the label row ("42/120"), turning to the danger colour
  past the limit.
- Under every field is a **reserved message line** (16px), empty until there is something to say, so a message
  never moves the fields below it.
- Text in fields wraps anywhere (text areas) or scrolls horizontally inside the input (single-line inputs); text
  areas grow with their content up to a maximum, then scroll.
- Read-only fields render as values (not disabled inputs); disabled fields explain why in a tooltip.

## Validation timing

1. Nothing shows while the user is first typing in an untouched field.
2. On **blur**, the field validates; an error shows in its message line with an icon (`role="alert"`) and the field
   gets the danger border and `aria-invalid`.
3. Once an error is showing, the field re-validates **on every change**, and the error clears as soon as it is fixed
   (a success tick is shown only where it helps, e.g. "Name available").
4. On **submit**, every field validates; if any fails, nothing is sent, all errors show, focus moves to the first
   invalid field, and a summary banner at the top of the form lists the count ("2 fields need attention").
5. **Server errors** map to their field by `@data-field`; anything that doesn't map shows in the form's banner.
   The submit button shows a spinner while saving and the form stays editable afterwards on failure.

## Masks

- Format masks (duration `03h 00m`, dates) show the fixed parts as a ghost behind the input, accept only valid
  characters, and move the caret past fixed parts. Pasting a valid value in another common format is normalised
  (`3h` → `03h 00m`).
- Character masks (alpha, alphanumeric, email) filter keystrokes, as `FormFields::FieldText`'s `apply-mask`
  modifier does today; format masks extend the same modifier.

## ACL

Pass `@data-field="<model>.<field>"` and `@aclContext` as today, so field-level ACL hides or disables fields.

## Leaving

A dirty form asks "Discard changes?" when the user navigates away or presses Esc in a modal form.
