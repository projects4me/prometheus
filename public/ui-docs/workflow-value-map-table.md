## Overview

`Workflow::ValueMapTable` is the **Map values** mode of a connector action input in the workflow editor. It turns a
trigger field's value into the remote system's value without code: a source field, rows of our value and their value,
and a default. It saves the `valueMap` expression of the Transform language (a multi-key object is the table; a table
of fewer than two rows is written as an `{ "object": … }` node).

## Arguments

| Argument | Type | Default | Meaning |
|---|---|---|---|
| `@property` | object | required | The input: `{ name, choices }`; `choices` (the schema's enum) make their side a dropdown |
| `@value` | object | none | The saved `{ expr }` tree, read once when the table is created |
| `@payloadFields` | array | `[]` | The trigger's payload paths, as `[{ path, type }]` |
| `@issuetypes` | array | `[]` | The Issuetype records our side picks from when the source is the issue type (stored by id, shown by name) |
| `@remoteOptions` | array | none | The choices the connector loaded for their side, as `[{ value, label }]`; they replace the schema enum, an empty list included |
| `@fromOptions` | array | none | The choices of the left column, as `[{ value, label }]`; none = detected from the source field, else free text |
| `@toOptions` | array | none | The choices of the right column and the Default, as `[{ value, label }]` (issue types, priorities, statuses, members); the picked option's value is stored, an id for records. Replaces `@remoteOptions` and the schema enum |
| `@fromTitle` | string | "Our value" | The left column's heading |
| `@toTitle` | string | "Their value" | The right column's heading |
| `@locked` | boolean | `false` | Shows the table without letting it change |

## Blocks

| Block | Yields | Meaning |
|---|---|---|
| none | | |

## Events

| Callback | Payload |
|---|---|
| `@onChange` | the `{ expr }` tree, or an empty string while no source field is picked |

## Classes and test selectors

| Element | Class | Test selector |
|---|---|---|
| Table | `.workflow-value-map` | `[data-value-map]` |
| Row pair | `.workflow-value-map__pair` | `[data-mapping-row]` |
| Message | `.workflow-value-map__error` | `[data-value-map-error]` |

## Do and Avoid

### Do

- Pick the source field first: our side offers issue types, priorities or statuses for those fields and text for any other.
- Use it only for an input a value can be mapped for; a tree it cannot read back is shown as a custom expression and kept.

### Avoid

- Do not map one of our values twice: the table refuses it ("Already mapped").
