# Workflow canvas

> **Phase 4 spec, in force.** Written with the workflow editor screen (aprom-5171); see the [component index](README.md) and the [design system](../design-system.md).

**Group:** Display · **Today:** `app/components/workflow/` · **Phase 4 change:** Restyle on `AppUi::Box` and `AppUi::Button`

The graph editor of the [workflow editor](../screens/ws/workflow.md): a palette of step kinds, a canvas with one card per step joined by edges, and the step's form beside it. Three components make the graph part.

## Components

| Component | Where it is | Role |
|---|---|---|
| `Workflow::NodePalette` | `app/components/workflow/node-palette.hbs` ✓ | The step kinds by category (Triggers, Conditions, Actors, Actions); click adds, drag drops on the canvas |
| `Workflow::FlowCanvas` | `app/components/workflow/flow-canvas.hbs` ✓ | The viewport: pan, wheel zoom, drop target, edges (SVG) and the zoom tools in the box header |
| `Workflow::CanvasNode` | `app/components/workflow/canvas-node.hbs` ✓ | One step card: header with icon and name, one row per output port |

The step form (`Workflow::PropertiesBox`, `StepForm`, `ConfigField`, `ActorPicker`, `CaseList`, `ConditionList`) is built from `AppUi::Box` and `FormFields::*` and has no page of its own.

## Options

| Component | Option | Values |
|---|---|---|
| `NodePalette` | `@disabled` | boolean; true while the graph is locked |
| | `@onAdd` | `(category, kind)` |
| `FlowCanvas` | `@graph` | the graph from `utils/workflow/graph` |
| | `@selectedNode`, `@locked`, `@trace` | selected node; locked boolean; run steps drawn on the nodes |
| | `@onAdd`, `@onMove`, `@onSelect`, `@onConnect`, `@onRemoveEdge` | actions |
| `CanvasNode` | `@node`, `@selected`, `@trace`, `@pendingPort` | |
| | `@onHeaderDown`, `@onPortDown`, `@onInputClick` | pointer actions from the canvas |

## States

| State | Look |
|---|---|
| Default | Card with a 3px top rule in the category colour: trigger `--p4m-color-warning`, condition `--p4m-color-link`, actor `--p4m-color-brand`, action `--p4m-color-success`, timer `--p4m-color-info` |
| Selected, or run by a test run | Accent border (`--p4m-color-brand`) |
| Has errors, or its test step failed | `--p4m-color-danger` border and an error icon whose tooltip lists the messages |
| Edge | Muted line; selected and taken edges `--p4m-color-brand`; an invalid edge (not allowed between the two steps) dashed in `--p4m-color-danger`; the edge being drawn dashed in brand. Specified, not built (BPM slices, [New components](../screens/ws/workflow.md#new-components-for-approval)): edges from error ports solid in `--p4m-color-danger`, which stays distinct from the dashed danger invalid edge, and edges from `compensate` dashed in `--p4m-color-text-muted` |
| Locked | Palette buttons disabled; the canvas shows the locked hint in its header |
| Read-only (a published version is open) | As Locked, and no node menu, connect or edge removal; selecting a node and zoom still work. The page shows the read-only banner ([workflow editor](../screens/ws/workflow.md#read-only-version-view)) |
| Empty | The empty hint in the middle of the dotted canvas |

## Layout

- The canvas is a `Box` without padding with a dotted background (a `radial-gradient` of `--p4m-color-border`).
- The zoom tools (out, level, in, fit) and the remove-edge button (only with an edge selected) are ghost icon buttons in the box tools.
- The border, header and port sizes of a node are the geometry the edges are drawn from (`utils/workflow/node-geometry.js`); the styles and the util change together.
- At 1180px and below the palette takes a row above the canvas; at 860px and below the canvas, the step form and the runs stack in one column.

## When it goes wrong

| Case | Rule |
|---|---|
| Long step names | The name truncates on the card header; the full text is in the step form |
| Many outputs | The card grows by one row per port; ports keep their order |
| Phone | View and light edit: select, edit a step, run a test. Dragging edges needs a larger screen |

## Rules

- Keep the output ports and branches: a `filter` step has pass and fail, a `run_agent` step has done, needs_input, blocked, failed and limit, a timer step (`delay`, `wait_until`) has done, and an `ask_user` step has replied and reassigned plus timeout only while its deadline is set.
- Pointer handlers stay on the canvas (`pointerdown` / `pointermove` / `pointerup`); do not turn the nodes into links.
- State classes are BEM modifiers (`workflow-node--selected`), never bare `.selected` or `.active`.
- BPM slices B to F (specified, not built) add the flow category, error and `compensate` ports, and several edges from a parallel split: see the editor spec's [New components for approval](../screens/ws/workflow.md#new-components-for-approval). This page changes with the issue that builds each one.
