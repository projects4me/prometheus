# Avatar and user chip

> **Phase 4 spec, in force.** Generated from the modern-UI canvas library card; see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Display · **Today:** In the Component Library today (stable or experimental entry) · **Phase 4 change:** Restyle

A person or an agent. Agents carry a robot marker so they are never mistaken for people.

## Components

| Component | Where it is | Current docs |
|---|---|---|
| `AppUi::Avatar` | `app/components/app-ui/avatar.hbs` ✓ | [`public/ui-docs/app-ui-avatar.md`](../../../public/ui-docs/app-ui-avatar.md) |
| `AppUi::UserChip` | `app/components/app-ui/user-chip.hbs` ✓ | [`public/ui-docs/app-ui-user-chip.md`](../../../public/ui-docs/app-ui-user-chip.md) |

![Avatar and user chip](img/avatar-and-user-chip.png)

The image shows, top to bottom: Sizes xs · s · m · ml · l; Agent; Stack; User chip.

## Options

| Option | Values | Default |
|---|---|---|
| `@user` | {id, name, type, profilePicture} | — |
| `@size` | xs 20 \| s 30 \| m 40 \| ml 64 \| l 96 | `m` |
| `@minSize` | steps down to fit | — |
| `UserChip @linked` | links to the profile | `false` |

## States

Each has a picture on the card: Image failed, No name.

## When it goes wrong

| Case | Rule |
|---|---|
| Long name | The name cuts off with “…” and a tooltip; the avatar never shrinks. |
| Avatar in a flex row with long text | The avatar keeps its size (`flex-shrink: 0`) and stays round, so it is never squeezed into an oval. |
