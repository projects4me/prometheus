# User profile

> **Proposed (Phase 4), not yet in force.** Canvas artboard `UserDetail`. Design rules: [design system](../../design-system.md).

| | |
|---|---|
| Route | `app.user.page` (`/app/user/:user_id`), from `app/router.js` |
| Today | `app/templates/app/user/page.hbs` (+ `User::Edit::ProfilePicture`, `user/profile-picture-cropper`, `UserProfile::SocialLinks`, `UserProfile::Identities`, `UserProfile::Skills`, `UserProfile::Qualification`, `UserProfile::TimeSpent`, `UserProfile::Collaboration`, `UserProfile::LatestProjects`, `UserProfile::LatestIssues`, `UserProfile::RecentActivities`, `UserProfile::CloseMembers`, `Charts::OpenClosedChart`) |
| Page pattern | detail |
| Change | layout change |

| Desktop | Phone |
|---|---|
| ![Desktop](img/user-detail-desktop.png) | ![Phone](img/user-detail-phone.png) |

## Purpose
See who a person is, what they work on and with whom; the person themselves (or an admin) edits the profile here.

## Regions
1. **Profile head** ([Box](../../components/box.md) → `AppUi::Box`, primary, full width): large [Avatar](../../components/avatar-and-user-chip.md) (`AppUi::Avatar @size="l"`) as a button that opens the *Profile picture* modal; name as the page `h1`; a muted line "title · timezone"; presence dot + "Online"; role label ([Status, tags, labels](../../components/status-tags-labels-and-priority.md) → `.label`); on the right **Edit profile** ([Button](../../components/button.md)) and a "more" [Dropdown](../../components/dropdown.md).
2. **Main column** (left, wider):
   - **Latest issues** (primary, no padding): [Data table](../../components/data-table.md) → `AppUi::DataTable`, columns #, Subject (link to the issue), Status (`AppUi::StatusLabel`).
   - **Recent activity**: `AppUi::Timeline` ([Key–value list, timeline](../../components/key-value-list-timeline-accordion-milestone.md)), grouped by day.
   - **Identities** (info variant): `AppUi::DataTable`, columns Provider, Handle, Email, Fingerprint (code, wraps), Status. This is `UserProfile::Identities` restyled; its add/edit controls stay.
3. **Side column** (right):
   - **Open and closed issues**: `Charts::OpenClosedChart` ([Stat tile, progress, chart](../../components/stat-tile-progress-chart.md)).
   - **Latest projects**: list rows, project badge + name link.
   - **Works most with** (warning): `AppUi::UserChip` rows with an issue count.
   - **Skills**: `AppUi::Tag` per skill + [Dotted add button](../../components/dotted-add-button.md) "Add skill" (`UserProfile::Skills`).
   - **Qualifications**: `.kv` list year → qualification (`UserProfile::Qualification`).
4. **Profile picture modal** ([Large modal](../../components/large-modal-and-bottom-sheet.md) → `AppUi::Modal @size=lg`): crop area, zoom out/zoom range/zoom in, `FormFields::FieldUpload`, left button **Remove picture**, primary **Save picture**. It wraps today's `user/profile-picture-cropper`.

## Data
- Today `routes/app/user/page.js` loads the user with `rels: 'badgeLevels,badges,timeSpent,projects,openClosedProject,openClosedIssue,collaboration,latestProjects,latestIssues,mostWorkedMembers,recentActivities'` and `limit: -1`, plus separate queries for `userskill`, `useridentity`, `userqualification`. Several of those rels are hasMany. Phase 4 loads the user with hasOne rels only (`openClosedIssue`, `openClosedProject`, `timeSpent`, `collaboration`) and queries the lists separately with their own limit:
  - `store.query('userlatestissue', { query: '(Userlatestissue.userId : <id>)', limit: 5 })`
  - `store.query('userecentactivity', { query: '(Userecentactivity.userId : <id>)', sort: 'dateCreated', order: 'DESC', limit: 10 })`
  - `userlatestproject` (limit 5), `userworkmostwith` (limit 5), `userskill`, `useridentity`, `userqualification` (limit -1, small sets).
  Check the exact field names on each model before writing the query.
- Each side box loads on its own (`AsyncResource`), so one failure doesn't blank the page.
- No live updates today; none added.

## Interactions
- Avatar click: opens *Profile picture* (only with `user.update`; otherwise the avatar is not a button).
- Edit profile: see *Change from today*; the inline editors stay the edit path until an edit route exists.
- Issue subject click: the issue page in its project.
- Skills, identities, qualifications: add/remove as today, each saving on its own.
- More menu: actions that exist today only (none besides edit); leave the menu out if it would be empty.

## States
- Loaded: as above.
- Loading: `AppUi::Skeleton::UserProfile` (exists) for the head; each box shows its own skeleton rows.
- Empty boxes: one line each ("No issues yet.", "No activity yet.", "No identities linked.") via `AppUi::EmptyState` small.
- Error: per box, `AppUi::EmptyState` with Retry. User not found: the 404 page.
- Read-only: a viewer without `user.update` sees no Edit, no avatar button, no add buttons.

## Phone and tablet
- ≤860px: one column; order is head, Latest issues, Recent activity, Identities, then the side boxes.
- ≤600px: head stacks (avatar, name, meta, buttons full width). Latest issues hides the # column; Identities hides Email and Fingerprint. The modal becomes a bottom sheet.

## Edge cases
- Long names, handles, fingerprints and URLs in activity wrap anywhere; they never widen a box.
- Agents' user records also open here; agents have their own page (`app.agent.page`), so link to it from the head when `user.type` is agent.
- Very large counts in the chart use thousands separators.

## Change from today
- Today: `col-md-3` profile card (picture, inline-editable name and title, social links, DOB, language, timezone) + identities, skills, qualification stacked under it; `col-md-9` with four stat boxes, then latest projects / latest issues / recent activity / works most with. Canvas: a full-width head, then a main column and a side column.
- Latest issues becomes a table with status labels.
- **Gap:** inline editing of name, title, date of birth and timezone (`AppUi::InlineEditable`) is replaced by an "Edit profile" button, but no user edit route exists (`app.admin.edit` is in the router with no route or template). Decision needed: keep the inline editors in the head (recommended, no new route), or add an edit route (new).
- **Gap:** social links (`UserProfile::SocialLinks`), date of birth and language are not on the canvas. Keep them in the head meta line or a small "About" `.kv` box.
- **Gap:** the Projects open/closed chart, Time spent (`UserProfile::TimeSpent`) and Collaboration (`UserProfile::Collaboration`) boxes are dropped. Keep them as stat tiles in the side column, or decide to remove them.

## New (needs its own issue)
- Presence ("Online" dot) on the profile: not in the app today; it would need Hermes presence data.
- A role label in the head (e.g. Admin): not shown today; needs the user's roles loaded (`userrole`).
- Remove picture: today's cropper only uploads; removing is new.
