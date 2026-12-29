# Expression editor

> **Phase 4 spec, proposed (NEW, needs the reviewer's approval).** See the [component index](README.md) and the [design system](../design-system.md).

**Group:** Inputs · **Phase 4 change:** New

Edits one expression tree of the transform language (Gaia: Transform D-002) in a workflow step: a connector action input in mode Expression, or an output row of the transform step ([Workflow editor](../screens/ws/workflow.md#transform-step)). The tree is the stored form; the editor never stores text that it parses.

## Built so far

aprom-5939 built `Workflow::ExpressionEditor` and `Workflow::ExpressionNode` for literals, fields and function calls (ui-docs page `public/ui-docs/workflow-expression-editor.md`, Component Library entry "Expression editor"). Where it differs from this spec, until the next issues:
- The literal type menu has **Whole number** and **Decimal** apart (the language types them apart: `12` and `{"decimal": "12.50"}`), so a decimal-only parameter is never given an integer by accident.
- The catalog has no parameter names or descriptions yet, so slots read "Argument 1" with the type in the tooltip and a muted type hint, and picker entries show the signature instead of a description.
- `@catalog` defaults to the library's catalog (`utils/transform/catalog.js`); `@onChange` is called with `(tree, valid)`.
- aprom-5940 added the **List** and **Object** forms (rows with "Add item" / "Add key" and a remove button; an object row has a key input that is written on change, an empty or taken key is refused with a message and the row keeps its key) and the preview (`Workflow::ExpressionPreview` in an `AppUi::Accordion` section, closed by default). A single-key object is written `{"object": {...}}` (Transform D-002), so its node's JSON path gains `.object` while it has one key.
- The preview evaluates on every valid change (no 400 ms delay, evaluation is local and cheap); the sample is the `@sample` object or the `@fields` paths with empty values. An evaluation error shows at its node and in the result.
- Collapsing below three levels, the tree summary line, the 200-line result limit and the phone bottom sheet are not built yet.

## Components

| Component | Where it will be | Built from |
|---|---|---|
| `Workflow::ExpressionEditor` | `app/components/workflow/expression-editor.hbs` (NEW) | the node, the preview, `AppUi::Callout` |
| `Workflow::ExpressionNode` | `app/components/workflow/expression-node.hbs` (NEW) | `FormFields::FieldText`, `FormFields::FieldRelate`, `FormFields::FieldSwitch`, `AppUi::Dropdown`, `AppUi::Button`, Dotted add button |
| `Workflow::ExpressionPreview` | `app/components/workflow/expression-preview.hbs` (NEW) | `AppUi::Accordion`, `FormFields::FieldTextArea`, `AppUi::Callout` |

## Options (`Workflow::ExpressionEditor`)

| Option | Values | Default |
|---|---|---|
| `@value` | the expression tree (JSON) | an empty node |
| `@onChange` | action, called with the new tree | required |
| `@fields` | the field options: trigger payload fields and `vars.<name>` groups | `[]` |
| `@catalog` | the transform function catalog from Gaia, with groups, parameter lists and types | required |
| `@sample` | the sample object for the preview, prefilled from the trigger's payload fields | `{}` |
| `@errors` | Gaia's validation errors keyed by node path | `{}` |
| `@label` / `@info` | field label row and tooltip, as `FormFields::Field*` | — |

## Node forms (Transform D-002)

A node is one of five forms, chosen with a form menu (`AppUi::Dropdown`, the node's leading icon button) on every node:
| Form | Control |
|---|---|
| **Literal** (typed) | a type menu (text, number, yes/no, nothing) and the value: `FormFields::FieldText`, `FormFields::FieldText @type="number"`, `FormFields::FieldSwitch`; "nothing" has no value |
| **Field** | `FormFields::FieldRelate` (searchable) over `@fields`, grouped: Trigger fields, Variables |
| **Function call** | the function name as a button that opens the function picker, then one **slot per parameter**, each a nested node, labelled with the parameter's name and an info tooltip with its description and type |
| **List** | rows of nested nodes, "Add item" (Dotted add button), remove per row |
| **Object** | rows of a key (`FormFields::FieldText`) and a nested node, "Add key", remove per row; keys unique |

- **Function picker**: an `AppUi::Dropdown` panel with a search field and the catalog's groups (text, number, date, list, logic, …) as headings; each entry shows the name and a one-line description; picking replaces the node and keeps the first arguments that still fit.
- **Slots**: required parameters always show. Optional parameters show as a muted "Add <name>" until added, then have remove. **Variadic** parameters show as a list of slots with "Add" and remove, between the function's minimum and maximum count. A slot that expects a type shows a muted type hint; a wrong type is an error, not blocked at input.
- Nesting indents each level with the token spacing and a left rule; deeper than three levels a node collapses to a one-line summary (`upper(vars.title)`) that expands on click.
- A tree summary line above the nodes reads the tree back as text, for orientation only (it is not editable).

## Errors

- Errors (Gaia's, per node path) show **at the failing node**: the node takes the has-errors state and its message sits in the node's reserved message line; the first one is focused on Apply. The editor also checks what it can locally and shows the same way: an empty slot ("Required"), a missing key, a duplicate key, an unknown field.
- An error on a collapsed node opens it. Messages wrap anywhere.

## Sample and preview

- `Workflow::ExpressionPreview` sits under the tree in an `AppUi::Accordion` section "Preview", closed by default.
- **Sample**: an editable JSON object (`FormFields::FieldTextArea`) prefilled from the trigger's payload fields with their sample values; invalid JSON shows "Not valid JSON" and the preview keeps its last result.
- **Result**: the value the tree gives for the sample, formatted by type (text, number, list and object as preformatted JSON that wraps anywhere), or the error at its node. It recomputes 400 ms after the last change, in the editor's own evaluation of the catalog.
- A fixed note: "This is a preview. Gaia's dry run is the authoritative result." with a link to the dry run box ([Dry run](../screens/ws/workflow.md#dry-run)). Where the preview and the dry run disagree, the dry run wins.
- The preview never calls Gaia, sends or saves anything.

## Behaviour

- Every change calls `@onChange` with a whole new tree (data in, events out); the editor keeps no state the tree can't hold.
- Keyboard: Tab through the controls; Enter on the function button opens the picker, arrows and Enter pick, Escape closes it.
- Phones (≤600px): nodes stack, the function picker opens as a bottom sheet ([Large modal and bottom sheet](large-modal-and-bottom-sheet.md)), taps are 44px.

## When it goes wrong

| Case | Rule |
|---|---|
| Catalog not loaded | `AppUi::ErrorState` with Retry in place of the editor. |
| Saved tree uses a function the catalog no longer has | The node shows the saved name in the has-errors state ("Unknown function"); picking another replaces it. |
| A field that no longer exists | Shown by its saved path in has-errors ("Unknown field"). |
| Very large trees | Nodes deeper than three levels collapse; the preview shows only the first 200 lines of a result with "Show all". |
