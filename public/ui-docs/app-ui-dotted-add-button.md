## Overview

`AppUi::DottedAddButton` is the small round "+" next to lists of people, tags and watchers (project members,
milestones, role members, a user's identities, skills and qualifications, the task board). It is a dashed circle in
the muted text colour that takes the accent on hover and focus, the small tap height (`--p4m-tap-sm`). `@title` is
its tooltip and its accessible name, so it is never an unlabelled icon. It renders only when the user has
`@aclContext`.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| `@title` | string | required | The tooltip and the `aria-label` |
| `@aclContext` | `module.action` | none | The permission the user needs; without it the button is not rendered |
| `@data-add` | string | none | Rendered as `data-add` on the button |
| `@class` | string | none | Extra classes on the button, for its placement in the parent |

## Blocks

| Block | Yields | Meaning |
|---|---|---|
| none | | |

## Events

| Callback | Payload |
|---|---|
| `@onClick` | the click event |

## Classes and test selectors

| Element | Class | Test selector |
|---|---|---|
| Button | `.app-ui-dotted-add-button` | `[data-test-dotted-add-button]`, `[data-add]` |

## Do and Avoid

### Do

- Put it at the end of the list or in the box header it adds to.
- Give it a `@title` that says what it adds ("Add a member").

### Avoid

- Do not resize or recolour it in a page: there is one size.
- Do not use it for primary actions; those are `AppUi::Button`.
