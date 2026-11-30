# Dependency layer

> **Phase 4 spec, in force** (aprom-5153). Written from the gantt screen spec; the canvas library has no card for it. See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Domain · **Today:** Exists, without a library entry · **Phase 4 change:** Restyle (tokens, `AppUi::Button`, `AppUi::Box`)

One SVG layer over the gantt timeline that draws the dependency lines between bars, the preview line while a link is drawn, and the line context menu.

## Components

| Component | Where it is |
|---|---|
| `AppUi::GanttChart::DependencyLayer` | `app/components/app-ui/gantt-chart/dependency-layer.hbs` ✓ |

## Options

| Option | Values | Default |
|---|---|---|
| `@dependencies` | lines: id, type (`blocks`, `relates`, `splits`), conflict flag | — |
| `@barRegistry`, `@registryVersion` | bar elements to route between | — |
| `@linkingState` | the drag in progress (preview line) | none |
| `@selectedIssueId` | the open issue: its lines thicken, the rest fade | none |
| `@onDeleteDependency` | called from the context menu's Delete link | — |

## Rules

- Routing, styles and the selected-issue emphasis are specified in [Gantt → Dependency lines](../screens/issues/gantt.md#dependency-lines).
- The layer has no pointer events except on a line itself. Colours and the menu shadow are tokens.
- Edge cases: a link to a collapsed milestone ends at the milestone row; a circular link is refused by the server.
