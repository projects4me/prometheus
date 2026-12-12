# Rich text editor

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Today:** In the Component Library today (experimental) · **Phase 4 change:** Restyle

Comments, descriptions and docs. @mentions people, #links issues, Ctrl+Enter sends.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Editor` | `app/components/app-ui/editor.hbs` ✓ | [`public/ui-docs/app-ui-editor.md`](../../../public/ui-docs/app-ui-editor.md) |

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
| `@minLines`, `@maxLines` | numbers: without `@compact`, the editing area starts at min lines, grows to max, then scrolls | fixed height |
| `@compact` | boolean: one line growing to about five, toolbar behind an "Aa" button | `false` |
| `<:actions>` | block: controls inside a compact box, bottom right (such as Send) | — |

## States

Each has a picture on the card: Disabled, Invalid.

**Compact** (`@compact`, the phone composers; screen `phone-compact-composer`): a 44px box one line high that grows with the content to about five lines, then scrolls inside. The mode tabs are hidden; the toolbar is hidden until the "Aa" icon button in the box (`aria-pressed`) opens it as one row above the text. The `<:actions>` block sits inside the box at the bottom right, aligned to the last line. The icon buttons inside are `--p4m-tap-sm` (the toolbar exception, design-system §4.8). Mentions, #links, image paste, Ctrl/Cmd+Enter and the clear event work as in the full editor.

## When it goes wrong

| Case | Rule |
|---|---|
| Pasted URL and code | Wraps anywhere; code blocks scroll sideways inside themselves. |
