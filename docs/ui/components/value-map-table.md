# Value map table

`Workflow::ValueMapTable`, the **Map values** mode of a connector action input ([Workflow editor, Value maps](../screens/ws/workflow.md#value-maps)). Built from `Workflow::MappingList`, `FormFields::FieldRelate` and `FormFields::FieldText`.

- **Source field**, then rows of **our value → their value** with remove and "Add row", then a **Default**.
- Our side by the source: issue type (Issuetype records, stored by id), priority, status, else text. Their side: the schema's enum as a dropdown, else text.
- A value used in two rows shows "Already mapped". The tree is checked with the Transform validator before save.
- Saved as `{ "expr": { "valueMap": [ { "field": … }, <table>, <default> ] } }`; a hand-written tree the table can't read stays as it is and shows as a custom expression.
- Phones (≤600px): our value above their value.

Library entry: `value-map-table`; docs `public/ui-docs/workflow-value-map-table.md`.
