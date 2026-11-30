# Box

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Display · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

The container for every section of a page. The variant names the kind of section and shows as a thin top rule.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Box` | `app/components/app-ui/box.hbs` ✓ | [`public/ui-docs/app-ui-box.md`](../../../public/ui-docs/app-ui-box.md) |

![Box](img/box.png)

The image shows, top to bottom: Variants; Tools, top slot and footer.

## Options

| Option | Values | Default |
|---|---|---|
| `@variant` | primary \| default \| info \| success \| warning \| danger | `primary` |
| `@noPadding` | boolean (lists and tables) | `false` |
| `@collapsed` | boolean | `false` |
| `@listView` | boolean | `false` |
| `@loading` | boolean (spinner overlay) | `false` |
| `@error` | string (alert line under the header) | none |

## Blocks

<:header> <:tools> <:top> <:body> <:bottom> <:footer>

## States

Each has a picture on the card: Collapsed, Loading, Error.

## When it goes wrong

| Case | Rule |
|---|---|
| Long title and several tools | The title wraps anywhere; tools keep their width on the right. |
