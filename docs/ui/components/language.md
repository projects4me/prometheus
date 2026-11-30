# Language select

> **Phase 4 spec, in force.** Written with the sign-in screen (aprom-5166); see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** `app/components/app-ui/language.hbs` · **Phase 4 change:** none (wraps an existing field)

A small select of the languages the app is translated into. It is a thin wrapper: it passes its options on to
`FormFields::FieldRelate` (`@relateType="relate-simple"`) with the list from the `language` service.

## Components

| Component | Where it is |
|---|---|
| `AppUi::Language` | `app/components/app-ui/language.hbs` ✓ |

## Options

| Option | Values | Default |
|---|---|---|
| `@value` | language code, e.g. `en` | — |
| `@onchange` | action receiving the chosen `{ value, label }` | `required` |
| `@placeholder` / `@label` | string | — |
| `@disabled` | boolean | `false` |
| `@validate` / `@message` | as on [select and relate fields](select-and-relate-fields.md) | — |
| `@aclContext` | module.action | — |

## Used on
- [Sign in](../screens/shell/sign-in.md): under the "Sign in" button, small. It sets `preferredLanguage` only; it does
  not change the language of the page.

## Rules
- Build language pickers from this component, never from a raw `<select>`.
- The options come from the `language` service; don't pass your own list.
