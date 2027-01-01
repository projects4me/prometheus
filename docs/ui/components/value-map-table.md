# Value map table

`Workflow::ValueMapTable`, the **Map values** mode of a connector action input ([Workflow editor, Value maps](../screens/ws/workflow.md#value-maps)). Built from `Workflow::MappingList`, `FormFields::FieldRelate` and `FormFields::FieldText`.

- **Source field**, then rows of **our value → their value** with remove and "Add row", then a **Default**.
- Our side by the source: issue type (Issuetype records, stored by id), priority, status, else text. Their side: the schema's enum as a dropdown, else text.
- Arguments `@fromOptions` (left column; none = detected from the source, else free text; an empty list also means free text, values are strings), `@toOptions` (right column and Default, `[{ value, label }]`, the picked option's value is stored, an id for records) and `@fromTitle`/`@toTitle` (column headings) let a caller give the choices for the incoming direction (a Jira value to ours). Without them the table behaves as above. `@connection` (the Integrationconnection record) makes a source field whose payload entry carries `options: { operation, field }` list its values in the left column, loaded through the option loader; the column stays typeable while it loads or fails. A saved value no option lists shows as itself.
- A value used in two rows shows "Already mapped". The tree is checked with the Transform validator before save.
- Saved as `{ "expr": { "valueMap": [ { "field": … }, <table>, <default> ] } }`; a hand-written tree the table can't read stays as it is and shows as a custom expression.
- Phones (≤600px): our value above their value.

Library entry: `value-map-table`; docs `public/ui-docs/workflow-value-map-table.md`.
