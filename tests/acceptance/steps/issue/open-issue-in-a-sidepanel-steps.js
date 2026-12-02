import steps from '../steps';
import { click, currentURL } from '@ember/test-helpers';

export default function (assert) {
    return steps(assert).
        when('User clicks on issue $issueIndex from issues list', async function (issueIndex) {
            let issue = server.schema.issues.find(parseInt(issueIndex));
            let subject = document.querySelector(`[data-test-issue-list-subject="${issue.issueNumber}"]`);
            assert.ok(subject, `Subject of issue ${issueIndex} should exist in the list`);
            await click(subject);
            assert.ok(true, `User clicks on issue ${issueIndex} from issues list`);
        }).
        then('The sidepanel should be rendered', async function () {
            assert.dom('[data-test-issue-list-quick-view]').exists('The quick view is rendered');
            assert.dom('[data-test-issue-list] [data-test-data-table-row]').exists('The list stays in place');
        }).
        then('The sidepanel header should not be covered by the app header', async function () {
            let appHeader = document.querySelector('.main-header');
            let close = document.querySelector('[data-test-issue-quick-view-close]');
            assert.ok(appHeader && close, 'The app header and the close button exist');
            let headerBottom = appHeader.getBoundingClientRect().bottom;
            let rect = close.getBoundingClientRect();
            assert.ok(rect.top >= headerBottom, `Close button top (${rect.top}) is at or below the app header bottom (${headerBottom})`);
        }).
        then('User should see the issue $issueIndex details in the sidepanel', async function (issueIndex) {
            let issue = server.schema.issues.find(parseInt(issueIndex));
            assert.ok(currentURL().includes(`issue=${issue.issueNumber}`), 'The open issue is kept in the URL');
            assert.dom('[data-test-issue-quick-view]').includesText(issue.subject);
        });
}
