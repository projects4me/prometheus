# Screens

> **Phase 4 spec, in force.** One spec per screen, with desktop and phone images (tablet for the key screens). Each spec names its route, today's template, the components it uses, its states and edge cases, what changes from today, and what is new.

The visual baseline in [`../baseline/`](../baseline/README.md) stays. Images here are the target for the rebuilt screen. The sample names and numbers in them are illustrative.


## Shell, sign-in and errors

| Screen | Route | Change | Images |
|---|---|---|---|
| [Header and navigation](shell/shell.md) | `app` | restyle · layout change (breadcrumb moves into the header; theme toggle and timezone banner are new) | [desktop](shell/img/shell-desktop.png) · [tablet](shell/img/shell-tablet.png) · [phone](shell/img/shell-phone.png) |
| [Sign in](shell/sign-in.md) | `signin` | restyle · layout change | [desktop](shell/img/sign-in-desktop.png) · [phone](shell/img/sign-in-phone.png) |
| [Reset password](shell/reset-password.md) | Request step | restyle | [desktop](shell/img/reset-password-desktop.png) · [phone](shell/img/reset-password-phone.png) |
| [Page not found](shell/not-found.md) | `app.error` | restyle | [desktop](shell/img/not-found-desktop.png) · [phone](shell/img/not-found-phone.png) |
| [Access denied](shell/access-denied.md) | `app.access-denied` | restyle (and fills today's blank page) | [desktop](shell/img/access-denied-desktop.png) · [phone](shell/img/access-denied-phone.png) |

## Dashboard and projects

| Screen | Route | Change | Images |
|---|---|---|---|
| [Dashboard](home/dashboard.md) | `app.index` | layout change | [desktop](home/img/dashboard-desktop.png) · [phone](home/img/dashboard-phone.png) |
| [Projects](home/projects.md) | `app.projects.index` | restyle · layout change | [desktop](home/img/projects-desktop.png) · [phone](home/img/projects-phone.png) |
| [New project](home/project-create.md) | `app.projects.create` | restyle · layout change | [desktop](home/img/project-create-desktop.png) · [phone](home/img/project-create-phone.png) |
| [Project overview](home/project-overview.md) | `app.project.index` | layout change | [desktop](home/img/project-overview-desktop.png) · [phone](home/img/project-overview-phone.png) |
| [Project settings](home/project-settings.md) | `app.project.settings.ai` | new screen (from existing components) | — |

## Issues and planning

| Screen | Route | Change | Images |
|---|---|---|---|
| [Issue list](issues/issue-list.md) | `app.project.issue.index` | layout change | [desktop](issues/img/issue-list-desktop.png) · [tablet](issues/img/issue-list-tablet.png) · [phone](issues/img/issue-list-phone.png) |
| [Issue detail](issues/issue-detail.md) | `app.project.issue.page` | layout change | [desktop](issues/img/issue-detail-desktop.png) · [tablet](issues/img/issue-detail-tablet.png) · [phone](issues/img/issue-detail-phone.png) |
| [New issue](issues/issue-create.md) | `app.project.issue.create` | layout change | [desktop](issues/img/issue-create-desktop.png) · [tablet](issues/img/issue-create-tablet.png) · [phone](issues/img/issue-create-phone.png) |
| [Edit issue](issues/issue-edit.md) | `app.project.issue.edit` | layout change | [desktop](issues/img/issue-edit-desktop.png) · [phone](issues/img/issue-edit-phone.png) |
| [Issue form: validation, errors, masks](issues/issue-form-states.md) | none | restyle (behaviour rules; see New for what the app lacks) | [desktop](issues/img/issue-form-states-desktop.png) · [phone](issues/img/issue-form-states-phone.png) |
| [Task board](issues/task-board.md) | `app.project.board` | layout change | [desktop](issues/img/task-board-desktop.png) · [tablet](issues/img/task-board-tablet.png) · [phone](issues/img/task-board-phone.png) |
| [Gantt](issues/gantt.md) | `app.project.gantt` | layout change | [desktop](issues/img/gantt-desktop.png) · [tablet](issues/img/gantt-tablet.png) · [phone](issues/img/gantt-phone.png) |
| [Calendar](issues/calendar.md) | `app.project.calendar` | new screen (the route exists, the screen is empty today) | [desktop](issues/img/calendar-desktop.png) · [phone](issues/img/calendar-phone.png) |

## Docs, threads and ideas

| Screen | Route | Change | Images |
|---|---|---|---|
| [Docs](collab/docs.md) | `app.project.wiki` | layout change now; co-editing, comments and history are a **new feature** (see New) | [desktop](collab/img/docs-desktop.png) · [phone](collab/img/docs-phone.png) |
| [Threads](collab/threads.md) | `app.project.conversation.index` | layout change | [desktop](collab/img/threads-desktop.png) · [phone](collab/img/threads-phone.png) |
| [Ideas](collab/ideas.md) | `app.project.idea.index` | layout change | [desktop](collab/img/ideas-desktop.png) · [phone](collab/img/ideas-phone.png) |

## People and settings

| Screen | Route | Change | Images |
|---|---|---|---|
| [Users](admin/users.md) | `app.settings.users` | restyle | [desktop](admin/img/users-desktop.png) · [phone](admin/img/users-phone.png) |
| [User profile](admin/user-detail.md) | `app.user.page` | layout change | [desktop](admin/img/user-detail-desktop.png) · [phone](admin/img/user-detail-phone.png) |
| [Create user](admin/user-create.md) | `app.user.create` | layout change | [desktop](admin/img/user-create-desktop.png) · [phone](admin/img/user-create-phone.png) |
| [Roles](admin/roles.md) | `app.role` | layout change, plus a permission-model change that needs a decision (see *Permission grid*) | [desktop](admin/img/roles-desktop.png) · [phone](admin/img/roles-phone.png) |
| [Settings](admin/settings.md) | `app.settings` | restyle | [desktop](admin/img/settings-desktop.png) · [phone](admin/img/settings-phone.png) |

## Workspaces, agents and workflows

| Screen | Route | Change | Images |
|---|---|---|---|
| [Workspaces](ws/workspaces.md) | `app.workspaces.index` | restyle | [desktop](ws/img/workspaces-desktop.png) · [phone](ws/img/workspaces-phone.png) |
| [Workspace](ws/workspace.md) | `app.workspace.index` | layout change | [desktop](ws/img/workspace-desktop.png) · [phone](ws/img/workspace-phone.png) |
| [Agents](ws/agents.md) | `app.agent.index` | restyle | [desktop](ws/img/agents-desktop.png) · [phone](ws/img/agents-phone.png) |
| [Agent detail](ws/agent-detail.md) | `app.agent.page` | layout change | [desktop](ws/img/agent-detail-desktop.png) · [phone](ws/img/agent-detail-phone.png) |
| [New agent](ws/agent-create.md) | `app.agent.create` | layout change | [desktop](ws/img/agent-create-desktop.png) · [phone](ws/img/agent-create-phone.png) |
| [Workflows](ws/workflows.md) | `app.workflow.index` | restyle | [desktop](ws/img/workflows-desktop.png) · [phone](ws/img/workflows-phone.png) |
| [Workflow editor](ws/workflow.md) | `app.workflow.page` | layout change | [desktop](ws/img/workflow-desktop.png) · [phone](ws/img/workflow-phone.png) |
| [Workflow run](ws/workflow-run.md) | **NEW route** | new screen (from existing parts) | [desktop](ws/img/workflow-run-desktop.png) · [phone](ws/img/workflow-run-phone.png) |
| [Integrations](ws/integrations.md) | **NEW route** `app.workspace.settings.integrations` | new screen (from existing parts) | none yet |
| [Integration connection](ws/integration-connection.md) | **NEW route** `app.workspace.connection` | new screen (from existing parts) | none yet |
