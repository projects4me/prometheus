## Overview

`Workflow::ExpressionEditor` edits one expression tree of the transform language (Transform D-002) without writing JSON. Each node has a form menu (Value, Field, Function) and the control of its form:

- **Value**: a type menu (Text, Whole number, Decimal, Yes/no, Nothing) and its input. A decimal is written `{"decimal": "12.50"}`.
- **Field**: a searchable picker over `@fields`. A saved path that is not in the list stays, with "Unknown field".
- **Function**: the function name opens a picker with a search field and the catalog's groups; each entry shows its signature. The call has one slot per argument, each a nested node labelled with its position and type. Optional and repeating arguments are added with "Add argument" and removed with the remove button, within the function's argument counts. Picking another function keeps the first arguments that still fit.

A slot offers only the literal types and functions whose type can fit the parameter. A wrong type is not blocked: it is an error at the node. The tree is checked with the transform library (`utils/transform/validate.js`) on every change; the error shows in the reserved message line of the node its JSON path names. A Gaia message for a path no node has shows above the tree. The tree is the stored form: every edit calls `@onChange` with a whole new tree, and an opened tree that is not edited is never rewritten.

Lists and objects show as read-only JSON for now; the preview is not built yet.

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| `@value` | JSON | `null` | The expression tree |
| `@fields` | array | `[]` | Field paths, as strings or `{ path, label }` |
| `@catalog` | TransformCatalog | the library's | The functions offered and checked against |
| `@errors` | object | `{}` | Gaia's messages by JSON path, e.g. `concat[1]` |
| `@label` | string | none | The label above the tree |
| `@info` | string | none | The label's tooltip |
| `@onChange` | action | required | Called with `(tree, valid)` |

## Blocks

| Block | Yields | Meaning |
|---|---|---|
| none | | |

## Events

| Callback | Payload |
|---|---|
| `@onChange` | the new tree, and whether it passes the checks |

## Classes and test selectors

| Element | Class | Test selector |
|---|---|---|
| Editor | `.workflow-expression-editor` | `[data-test-expression-editor]` |
| Node | `.workflow-expression-node` (`.is-invalid` with an error) | `[data-test-expression-node="<JSON path>"]`, `[data-expression-form]` |
| Form menu and its entries | `.workflow-expression-node__form` | `[data-test-expression-form-menu]`, `[data-test-expression-form="literal\|field\|call"]` |
| Type menu and its entries | `.workflow-expression-node__type` | `[data-test-expression-type-menu]`, `[data-test-expression-type]` |
| Literal input | | `[data-test-expression-literal="<type>"]` |
| Function picker, search and entries | `.workflow-expression-node__function` | `[data-test-expression-function-menu]`, `[data-test-expression-function-search]`, `[data-test-expression-function="<name>"]` |
| Argument slot, add and remove | `.workflow-expression-node__slot` | `[data-test-expression-slot]`, `[data-test-expression-add]`, `[data-test-expression-remove]` |
| Node message line | `.workflow-expression-node__message` | `[data-test-expression-error]` |
| Message no node holds | `AppUi::Callout` | `[data-test-expression-error-other]` |

## Do and Avoid

### Do

- Pass the fields the step can read, so a field node offers them and flags the others.
- Store the tree `@onChange` gives as it is, and pass Gaia's errors back by path.

### Avoid

- Do not store text the editor would parse; the tree is the stored form.
- Do not block saving on `valid` alone: Gaia's dry run is the authoritative check.
