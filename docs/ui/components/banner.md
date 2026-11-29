# Banner

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Feedback · **Today:** New component · **Phase 4 change:** New component

An ongoing condition: timezone mismatch, offline, read-only workspace. Floats under the header and never pushes the page.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Banner` | `app/components/app-ui/banner.hbs` ✓ (drawn by `AppUi::BannerHost`, posted through `services/banners.js`) | [`public/ui-docs/app-ui-banner.md`](../../../public/ui-docs/app-ui-banner.md) |

> `AppUi::Banner` landed in aprom-5124: the banners service (`show()`) holds the list, `AppUi::BannerHost` in the application template draws the current one (the most serious, the newest of equals; the others wait). The timezone prompt (`controllers/app.js`) and the live reload prompt (`services/live-reload-prompt.js`) are its first users; the timezone update's result is a toast.

![Banner](img/banner.png)

The image shows, top to bottom: Kinds.

## Options

| Option | Values | Default |
|---|---|---|
| `kind` | warn \| info \| err | `warn` |
| `text` | one or two sentences | — |
| `actions` | up to two buttons, `{ label, onAction }` | — |
| `dismissible` | boolean | `true` |

## When it goes wrong

| Case | Rule |
|---|---|
| Narrow screen | Text and actions wrap; on phones the banner sits at the bottom. |
