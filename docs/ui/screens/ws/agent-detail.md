# Agent detail

> **Phase 4 spec, in force.** Canvas artboard `AgentDetail`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.agent.page` (`/app/agent/:agent_id`), from `app/router.js`. Related: `app.agent.tools` (`/app/agent/tools`), `app.agent.skills` (`/app/agent/skills`), `app.agent.edit`. |
| Today | `app/templates/app/agent/page.hbs` (+ `Agent::Credentials`, `Agent::Workflows`, `Agent::Badge`, `User::Edit::ProfilePicture`, `UserProfile::Identities`, `AppUi::Timeline`, `AppUi::Dropdown`) |
| Page pattern | detail |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/agent-detail-desktop.png) | ![Phone](img/agent-detail-phone.png) |

## Purpose
See what an agent is, how it is set up, what it can use, which workflows run it and what it did; manage its credentials and status.

## Regions
1. **Head** ([Box](../../components/box.md) primary, full width): avatar ([Avatar and user chip](../../components/avatar-and-user-chip.md), `ml`), name as `h1`, line "Sponsored by <name> · <purpose>"; buttons **Credentials** (opens the *Credentials* modal) and **Edit** (`app.agent.edit`).
2. **Main column**:
   - **Role prompt** (primary): read-only `AppUi::Editor` ([Rich text editor](../../components/rich-text-editor.md)) showing the markdown, with an edit icon (`app.agent.edit`). Keep today's Show more / Show less for long prompts.
   - **Tools and skills** (info): `AppUi::Tag` per granted tool and skill ([Status, tags, labels](../../components/status-tags-labels-and-priority.md)) and a [Dotted add button](../../components/dotted-add-button.md) "Add tool" that goes to `app.agent.tools`.
   - **Workflows that use this agent**: `Agent::Workflows` restyled as list rows (icon, workflow link, run count).
   - **Activity**: `AppUi::Timeline` ([Key–value list, timeline](../../components/key-value-list-timeline-accordion-milestone.md)).
3. **Side column**:
   - **Access** (warning): `.kv` Sponsor (`AppUi::UserChip`), Escalates to, Roles (labels), Projects, Scopes (tags), Member of (workspace).
   - **Models and limits** (info): `.kv` Simple work, Complex work, Permission mode, Max turns, Runs per issue.
   - **Identities**: `.kv` GitHub handle, Git email. This is `UserProfile::Identities` for the agent's user, restyled; keep its add/edit controls.
4. **Credentials modal** ([Modal](../../components/modal.md) sm): warning callout about rotating; `.kv` Token (masked), Created, Last used; primary **Rotate token**, secondary Close. Wraps `Agent::Credentials`.

## Data
- `routes/app/agent/page.js` loads the agent (`rels: 'user,sponsor'`), then separate queries for `userrole` (rels role), `membership` (rels project), `useridentity`, `agenttool`, `agentskill`, `tool`, `toolserver`, `skill`, and activities (limit 50). Keep this shape; it already follows the hasMany rule.
- `Agent::Workflows` loads workflows that reference the agent on insert (`workflow.read`).
- No live updates today.

## Interactions
- Credentials: Issue (when none), Rotate, Revoke, Copy; a newly issued secret shows once with Copy, as `Agent::Credentials` does today.
- Status: today a dropdown on the status label switches Active / Disabled (`changeStatus`). Keep it in the head next to the name (see gaps).
- Avatar: with `user.update`, opens the picture cropper (`User::Edit::ProfilePicture`), as today.
- Workflow link: `app.workflow.page`. "All workflows" footer link: `app.workflow.index`.
- ACLs: `agent.read`, `agent.update` (Edit, status, prompt edit), `user.update` (picture), `workflow.read`.

## States
- Loaded: as above.
- Loading: per-box skeletons.
- Empty: "No tools granted.", "No skills granted.", "No workflows use this agent.", "No activity yet.", "No delegation" for scopes (today's keys).
- Not found: 404; load failure: 500 (`notFound`, `loadFailed`).
- Read-only viewer: no Edit, Credentials or status menu.

## Phone and tablet
- ≤860px: one column; order head, Role prompt, Access, Models and limits, Tools and skills, Workflows, Activity, Identities.
- ≤600px: head stacks; Credentials and Edit go full width; the modal becomes a bottom sheet.

## Edge cases
- Long role prompts collapse to a few lines with Show more.
- Long emails and URLs wrap anywhere.
- Autonomous agent (no sponsor): head line reads "Autonomous · <purpose>".
- Many tools: tags wrap; whole-server grants show a "whole server" marker.

## Change from today
- Today: one header box holding identity and all facts (purpose, sponsor, permission mode, limits, three models, scopes), then role prompt, workflows, tools table, skills, activity on the left; credentials, roles & projects and identities on the right. Canvas splits the facts into the Access and Models and limits boxes on the right and moves credentials into a modal.
- **Gap:** the Active/Disabled status label and its menu are not on the canvas. Keep them in the head.
- **Gap:** the agent's email and the agent badge (`Agent::Badge`) are not in the head. Keep both.
- **Gap:** the escalation model (`config.escalation`) is not in Models and limits; the canvas shows "Escalates to" as a person in Access instead. Keep the model row; the person is new.
- **Gap:** the tools table today shows the server, whole-server marker and the permission rule per grant; tags lose the rule. Keep the rule (tag tooltip or a compact table).
- **Gap:** skill versions (`v1.2`) and the links to the Tools and Skills catalogs. Keep the version on the tag and both catalog links in the box header.
- **Gap:** `Agent::Credentials` today shows client id and secret with Issue, Rotate and Revoke; the canvas modal shows a token with Rotate only. Keep Issue, Revoke and the client id.
- **Gap:** today's Workflows table columns Trigger, Referenced in, Scope and Status become a short list. Keep Status at least.

- **Built (aprom-5169):** the page is on `AppUi::PageHead` and `AppUi::Box`; facts are key-value lists in Access and Models and limits; tools and skills are `AppUi::Tag`s (the permission rule and server in the tooltip, version on the skill tag); workflows are list rows with a status tag. The status dropdown, email, badge, escalation model, catalog links and the credentials actions (issue, rotate, revoke, client id) are kept. Credentials stay an inline box in the side column, not the modal; the head Credentials button and the Escalates-to person / Member-of workspace stay open.

## New (needs its own issue)
- "Escalates to" person and "Member of" workspace in Access: not in the agent data today.
- Run count per workflow on this page: not loaded by `Agent::Workflows` today.
