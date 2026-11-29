import steps from '../steps';
import { currentURL, findAll, waitUntil } from '@ember/test-helpers';
import { chooseOption, openSelect, searchSelect } from 'prometheus/tests/helpers/select';

export const given = function () {
    return [
        {
            "there are $issuesCount issues in the application": (assert, ctx) => async function (issuesCount) {
                let issues = server.createList('issue', parseInt(issuesCount));
                let project = server.create('project');

                //Updating issue relationship with project for not getting error through data tables
                issues.forEach((issue) => {
                    issue.update({
                        projectId: project.id
                    })
                });

                ctx.set('currentProject', project);
                assert.ok(true, `there are ${issuesCount} issues in the application`);
            }
        },
        {
            "the search cannot match by meaning": (assert, ctx) => async function () {
                ctx.set('searchSemanticUnavailable', true);
                assert.ok(true, 'the search reports semantic matching as unavailable');
            }
        }
    ];
}

export const when = function () {
    return [
        {
            "User clicks on global search": (assert) => async function () {
                await openSelect('div.app-header-search');
                assert.ok(true, 'drop down opens up');
            }
        },
        {
            "User search for $issue": (assert, ctx) => async function (issue) {
                ctx.set('fieldSearched', 'Issue.issueSubject');
                await searchSelect('div.app-header-search', `${issue}`);
                assert.ok(true, `User searched for ${issue}`);
                ctx.set('fieldSearched', null);
            }
        },
        {
            "User selects $issue": (assert) => async function (issue) {
                // The results load after the debounced search: wait for the option, or selectChoose
                // treats the text as a CSS selector and throws.
                await waitUntil(() => findAll('.ember-power-select-option')
                    .some((option) => option.textContent.includes(issue)));
                await chooseOption('div.app-header-search', `${issue}`);
                assert.ok(true, `${issue} selected`);
            }
        }
    ];
}

export const then = function () {
    return [
        {
            "User is navigated to Issue $issueNumber detail view": (assert, ctx) => async function (issueNumber) {
                let shortCode = ctx.get('currentProject').shortCode;
                assert.equal(currentURL(), `/app/project/${shortCode}/issue/${issueNumber}`, `user is navigated to detail view of Issue # ${issueNumber}`);
            }
        },
        {
            "the global search lists $subject only": (assert, ctx) => async function (subject) {
                let options = findAll('[data-test-global-search-option]').map((el) => el.textContent.replace(/\s+/g, ' ').trim());
                assert.equal(options.length, 1, 'one issue matches');
                assert.ok(options[0].endsWith(`- ${subject}`), `the option is ${subject}`);
                let search = (ctx.get('searchRequests') || []).at(-1);
                assert.equal(search?.q, subject, 'the header asked the search API');
            }
        },
        {
            "the global search says only word matches are shown": (assert) => async function () {
                assert.dom('[data-test-global-search-note]').exists('the note is shown under the options');
            }
        }
    ];
}

export default function (assert) {
    return steps(assert);
}