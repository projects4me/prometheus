import { fillIn, currentURL, visit, click } from '@ember/test-helpers';
import steps from '../steps';
import { Collection } from 'miragejs';
import { chooseOption, chooseOptionAt, openSelect, searchSelect, selectedItemSelector } from 'prometheus/tests/helpers/select';

export const given = function () {
    return [
        {
            "$userName selects Project $projectId": (assert, ctx) => async function (userName, projectId) {
                let project = server.schema.projects.find(projectId);
                project = project ?? server.create('project');

                let users = new Collection('user');
                let user = server.schema.users.findBy({name: userName});
                users.models = [user];
                project.update({
                    id: projectId,
                    members: users
                });
                ctx.set('currentProject', project);
                assert.equal(project.id, projectId);
            }
        },
        {
            "$userName account status is $accountStatus": (assert, ctx) => async function (userName, accountStatus) {
                let user = server.schema.users.findBy({name: userName});
                user.update({ accountStatus: accountStatus });
                assert.equal(user.accountStatus, accountStatus);
            }
        }
    ];
}

export const when = function () {
    return [
        {
            "User navigates to issue create page": (assert, ctx) => async function () {
                let currentProject = ctx.get('currentProject');
                await visit(`/app/project/${currentProject.shortCode}/issue/create/`);
                assert.equal(currentURL(), `/app/project/${currentProject.shortCode}/issue/create`, `User navigates to issue create page`);
            },
        },
        {
            "User enters $content in subject": (assert) => async function (content) {
                let inputElement = document.querySelector('div[data-field="issue.subject"] input');
                await fillIn(inputElement, content);
                assert.ok(true, "User enters subject");
            }
        },
        {
            "User enters $content in description": (assert) => async function (content) {
                let inputElement = document.querySelector('div[data-field="issue.description"]  div.tui-editor-contents.tui-editor-contents-placeholder');
                await fillIn(inputElement, content);
                assert.ok(true, "User enters description");
            }
        },
        {
            "User selects option $id of $module $field": (assert) => async function (id, module, field) {
                let selectEl = document.querySelector(`div[data-field="${module}.${field}"] > div.field-select__control`);
                await chooseOptionAt(selectEl.querySelector('div'), id - 1);
                assert.ok(true, "User selects type");
            }
        },
        {
            "User selects $value value for $module $field": (assert) => async function (value, module, field) {
                let selectEl = document.querySelector(`div[data-field="${module}.${field}"] > div.field-select__control > div`);
                await chooseOption(selectEl, value);
                assert.ok(true, `User selects option ${value} of ${module} ${field}`);
            }
        },
        {
            "User selects option $id from milestone": (assert) => async function (id) {
                await openSelect('div[data-field="issue.milestone"] > div.field-select__control.select-input');
                await chooseOptionAt('div[data-field="issue.milestone"] > div.field-select__control.select-input > div', id); //not subtracted by 1 because it has it default value
                assert.ok(true, "User selects milestone");
            }
        },
        {
            "User selects issue #$issueNumber as parent issue": (assert) => async function (issueNumber) {
                await openSelect('div[data-field="issue.parentId"]');
                await searchSelect('div[data-field="issue.parentId"]', issueNumber);
                await chooseOptionAt('div[data-field="issue.parentId"]', issueNumber);
                assert.ok(true, `User selects issue #${issueNumber} as parent issue`);
            }
        },
        {
            "User clicks on save button": (assert) => async function () {
                // Prefer an open modal's confirm button over other page saves
                let btn = document.querySelector('.modal.in .app-ui-modal__footer button[data-btn="save"]')
                    || document.querySelector('.modal.show .app-ui-modal__footer button[data-btn="save"]')
                    || document.querySelector('.app-ui-modal__footer button[data-btn="save"]')
                    || document.querySelector('button[data-btn="save"]');
                await click(btn);
                assert.ok(true, "User clicks on save button");
            }
        }
    ];
}

export const then = function () {
    return [
        {
            "The page should show no missing translation": (assert) => async function () {
                assert.notOk(document.body.textContent.includes('Missing translation'), 'No "Missing translation" text on the page');
            }
        },
        {
            "$userName should be $field": (assert) => async function (userName, field) {
                let selector = `${selectedItemSelector(`div[data-field='issue.${field}']`)} span.username`;
                let assigneeElement = document.querySelector(selector);
                assert.equal(assigneeElement.innerText, userName, `${userName} should be ${field}`);
            }
        },
        {
            "User is navigated to issue detail view": (assert, ctx) => async function () {
                let currentProject = ctx.get('currentProject');
                let LatestCreatedIssue = ctx.get('latestCreatedIssue');
                assert.equal(currentURL(), `/app/project/${currentProject.shortCode}/issue/${LatestCreatedIssue.id}`, 'url matched');
            }
        },
        {
            "Issue subject is $content": (assert) => async function (content) {
                let el = document.querySelector('[data-field="issue.subject"] span.issue-subject');
                assert.equal(content, el.innerText, 'subject matched');
            }
        },
        {
            "Issue description is $content": (assert) => async function (content) {
                let el = document.querySelector('[data-field="issue.description"] .issue-description > p');
                assert.equal(content, el.innerText, 'description matched');
            }
        },
        {
            "Issue parent issue is #$issueNumber": (assert) => async function (issueNumber) {
                let parentIssue = server.schema.issues.findBy({issueNumber: parseInt(issueNumber, 10)});
                assert.dom(`[data-field="issue.parentissue"] a`).hasText(`#${parentIssue.issueNumber} - ${parentIssue.subject}`);
            }
        }
    ];
}

export default function (assert) {
    return steps(assert);
}