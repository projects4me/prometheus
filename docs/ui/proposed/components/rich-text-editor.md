# Rich text editor

> **Proposed (Phase 4), not yet in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (experimental) · **Phase 4 change:** Restyle

Comments, descriptions and docs. @mentions people, #links issues, Ctrl+Enter sends.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Editor` | `app/components/app-ui/editor.hbs` ✓ | [`public/ui-docs/app-ui-editor.md`](../../../../public/ui-docs/app-ui-editor.md) |

![Rich text editor](img/rich-text-editor.png)

The image shows, top to bottom: Form field; Read only.

## Options

| Option | Values | Default |
|---|---|---|
| `@value` | html \| markdown | — |
| `@output` | html \| markdown | `html` |
| `@editType` | wysiwyg \| markdown | `wysiwyg` |
| `@usersList` | enables @mentions | — |
| `@issueSearch` | enables #links | — |
| `@readonly / @disabled` | boolean | `false` |
| `@onSubmit` | Ctrl/Cmd+Enter when not empty | — |
| `@onImage` | paste or drop an image | — |

## States

Each has a picture on the card: Disabled, Invalid.

## When it goes wrong

| Case | Rule |
|---|---|
| Pasted URL and code | Wraps anywhere; code blocks scroll sideways inside themselves. |
