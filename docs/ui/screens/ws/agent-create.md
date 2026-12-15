# New agent

> **Phase 4 spec, in force.** Canvas artboard `AgentCreate`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.agent.create` (`/app/agent/create`) and `app.agent.edit` (`/app/agent/edit/:agent_id`), from `app/router.js`; both render `app/templates/app/agent/create.hbs` (`isEdit` switches titles and ACL) |
| Today | `app/templates/app/agent/create.hbs` (`FormFields::FieldText`, `AppUi::Editor`, `FormFields::FieldRelate`, `FormFields::FieldRelateMulti`, `FormFields::FieldCheckbox`) |
| Page pattern | form |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/agent-create-desktop.png) | ![Phone](img/agent-create-phone.png) |

## Purpose
Create or edit an agent: its identity, sponsor, role prompt, models and limits, and what it may access.

## Regions
1. **Page head**: "New agent" (or "Edit agent · <name>"), back link to Agents. Breadcrumb Agents / New.
2. **Error callout** after a failed save ([Callout and alert](../../components/callout-and-alert.md), danger).
3. **Agent box** (primary, main column): Name (required, [Text field](../../components/text-field.md)), Sponsor (`FormFields::FieldRelate` `relate-user`, with info icon "The person responsible for what the agent does"), Escalates to, Roles (`FormFields::FieldRelateMulti`), Role prompt (full width, [Rich text editor](../../components/rich-text-editor.md) → `AppUi::Editor`, markdown, min height 140px).
4. **Models and limits box** (info, main column): Simple work, Complex work (model selects, [Select and relate fields](../../components/select-and-relate-fields.md)), Permission mode (select), Max turns (number), Runs per issue (number).
5. **Access box** (warning, side column): Projects (`FieldRelateMulti`), Scopes (`FieldRelateMulti` with search).
6. **Actions** below the boxes: Cancel, **Create agent** (or **Save** when editing), busy while saving.

## Data
- New: an `agent` record; edit: the agent by id (`routes/app/agent/edit.js`). `usersList`, `rolesList`, `projectsList`, `scopeOptions`, `modelOptions`, `permissionModeOptions` come from the existing controller.
- Save: `save "agentForm" "agent"` (agent, then `userrole` and `membership` rows), as today.

## Interactions
- Create/Save validates (`agentForm` rules); errors show the callout and field messages. On success: toast and go to `app.agent.page`.
- Cancel returns to the list (create) or the agent page (edit).
- Email is read-only when editing, as today.
- ACLs: `agent.create` / `agent.update` on the form; `userrole.create` on Roles; `membership.create` on Projects.

## States
- Loaded: empty form with Name focused (create), or filled (edit).
- Saving: primary button busy and disabled.
- Error: callout + messages ("Enter a name.", "Must be between 1 and 10.").
- Edit of a missing agent: 404 (`notFound`); load failure: 500 (`loadFailed`), as today.

## Phone and tablet
- ≤860px: Access drops under the main column.
- ≤600px: one column; the model and limit fields stack; Cancel and Create sit in a fixed bottom action bar, full width, 44px.

## Edge cases
- Long names wrap; a very long role prompt scrolls inside the editor, the editor grows to a max height.
- Numeric fields reject non-numbers in the field, and Gaia's range errors map to the field.
- No users to sponsor: the field shows its placeholder; it stays optional (see *Change from today*).

## Change from today
- Today: one big box with all fields + a side column with Sponsor and Access boxes. Canvas: Agent box and a separate Models and limits box in the main column; Sponsor moves into the Agent box; Access stays on the side.
- **Gap:** Email (required at create, the agent's login identity, `agent.email`) is not on the canvas. Keep it under Name.
- **Gap:** Purpose (`agent.purpose`, the one-line summary shown on the list and detail) is not on the canvas. Keep it.
- **Gap:** the escalation **model** (`modelConfig.escalation`, a third model select) is missing; the canvas instead shows "Escalates to" as a **person**. These are different things. Keep the escalation model in Models and limits. A person to escalate to is new (see New).
- **Gap:** the Active checkbox (`agent-active`) is missing. Keep it in the Access box as a `FormFields::FieldSwitch`.
- **Decision:** the canvas marks Sponsor required. Today it is optional: an agent without a sponsor is "Autonomous". Keep it optional unless Gaia changes the rule.
- Built: `AppUi::PageHead` with a back link, Agent box (Name, Email, Purpose, Sponsor optional, Roles, Role prompt), Models and limits box (three models, permission mode, max turns, runs per issue), Access box (Workspace, Runtime, Scopes, Active switch, and the AI for all projects switch for workspace admins, aprom-5768). Cancel and Save sit below the boxes, right-aligned; the fixed bottom action bar on phones and the error callout are not built yet.
- Max runs per issue is labelled "Runs per issue".

## New (needs its own issue)
- "Escalates to" (a person the agent hands work to): not in the `agent` model today.
- Sponsor required, if chosen.
