import yadda from 'yadda';
import Context from '../../../mirage/yadda-context/context';
import * as setModel from './common-steps/set-model-steps';
import * as signIn from './app/sign-in-steps';
import * as formField from './common-steps/form-field-steps';
import * as navigation from './common-steps/navigation-steps';
import * as issueCreate from './issue/create-issue-steps';
import * as editIssue from './issue/edit-issue-steps';
import * as date from './common-steps/date-steps';
import * as updateIssueStatus from './taskboard/update-issue-status-steps';
import * as mirageServerConfig from './mirage/mirage-server-config-steps';
import * as createListOfFactory from './mirage/create-list-of-factory-steps';
import * as updateFactoryField from './mirage/update-factory-field-steps';
import * as signout from './app/sign-out-steps';
import * as globalSearch from './app/global-search-steps';
import * as filterIssuesBoard from './taskboard/filter-issues-steps';
import * as redirectToSocialLinks from './profile/redirect-to-user-social-links-steps';
import * as checkIssuesListIssueToday from './dashboard/recent-issues/check-list-of-issue-steps';
import * as searchIssueFromIssueToday from './dashboard/recent-issues/search-issue-from-list-steps';
import * as selectIssueFromIssueToday from './dashboard/recent-issues/select-and-navigate-to-issue-steps';
import * as renderListOfIssues from './issue/render-list-of-issues-steps';
import * as renderListOfUsers from './user-management/render-list-of-users-steps';
import * as projectCreate from './project/create-project-steps';
import * as projectSearchFromList from './project/search-project-from-list-steps';
import * as issueSearchFromList from './issue/search-issue-from-list-steps';
import * as ezSearchIssueList from './issue/ez-search-issue-list-steps';
import * as selectAndNavigateToProject from './project/select-and-navigate-to-project-steps';
import * as commentOnIssue from './issue/comment-on-issue-steps';
import * as createConversation from './conversation/create-conversation-steps';
import * as addCommentOnConversation from './conversation/add-comment-on-conversation-steps';
import * as navigateToUserProfile from './profile/navigate-to-user-profile-steps';
import * as selectProjectFromHeader from './app/select-project-from-header-steps';
import * as addAProjectMember from './project/add-a-project-member-steps';
import * as setMilestoneIssues from './common-steps/set-milestone-issues-steps';
import * as logTimeForIssue from './issue/log-time-for-an-issue-steps';
import * as estimateTimeForIssue from './issue/add-estimate-time-for-issue-steps';
import * as verifyLatestProjects from './profile/verify-list-of-latest-projects-steps';
import * as verifyLatestIssues from './profile/verify-list-of-latest-issues-steps';
import * as navigateToLatestProject from './profile/navigate-to-one-of-latest-project-steps';
import * as navigateToLatestIssue from './profile/navigate-to-one-of-latest-issue-steps';
import * as navigateToMostWorkedMember from './profile/navigate-to-one-of-most-worked-member-steps';
import * as verifyRecentActivities from './profile/verify-list-of-recent-activities-steps';
import * as searchUserFromList from './user-management/search-user-from-list-steps';
import * as navigateToUser from './user-management/navigate-to-a-user-steps';
import * as changeUserAccountStatus from './user-management/change-user-account-status-steps';
import * as changeMultipleUserAccountStatus from './user-management/change-multiple-user-account-status-steps';
import * as createUser from './user/create-a-user-steps';
import * as checkPaginationFunctionalityOfUser from './user-management/check-pagination-functionality-steps';
import * as sortUsers from './user-management/sort-users-steps';
import * as renderRoles from './role/render-roles-steps';
import * as roleBrowser from './role/role-browser-steps';
import * as userBrowser from './user/user-browser-steps';
import * as deleteRole from './role/delete-role-steps';
import * as searchRole from './role/search-role-steps';
import * as editRoleFields from './role/edit-role-fields-steps';
import * as createRole from './role/create-role-steps';
import * as inlineEditing from './form-fields/inline-editing';
import * as enterDataIntoDifferentFields from './form-fields/enter-data-into-different-fields';
import * as checkFieldData from './form-fields/check-field-data';
import * as renderPermissions from './role/render-permissions-steps';
import * as setRequestQuery from './common-steps/set-request-query-steps';
import * as deleteMemberFromProject from './project/delete-member-from-project-steps';
import * as timezoneChange from './user/timezone-change-steps';
import * as massUpdateIssues from './issue/mass-update-issues-steps';
import * as listSteps from './common-steps/list-steps';
import * as renderListOfNotifications from './notification/render-list-of-notifications-steps';
import * as markReadNotifications from './notification/mark-read-notifications-steps';
import * as openIssueFromNotification from './notification/open-issue-from-notification-steps';
import * as filterIssuesRecentIssues from './dashboard/recent-issues/filter-issues-steps';
import * as loadMoreIssues from './dashboard/recent-issues/load-more-issues-steps';
import * as yaddaContextSteps from './common-steps/yadda-context-steps';
import * as widgets from './common-steps/widgets';
import * as issueDetailsPanel from './common-steps/issue-details-panel-steps';
import * as hermesLive from './live/hermes-live-steps';
import * as settingsArea from './settings/settings-area-steps';
import * as issueTypes from './settings/issue-types-steps';
import * as issueStatuses from './settings/issue-statuses-steps';
import * as services from './settings/services-steps';
import * as emailSettings from './settings/email-steps';
import * as developerComponentLibrary from './developer/component-library-steps';
import * as conversationBrowser from './conversation/conversation-browser-steps';
import * as peopleBrowser from './people/people-browser-steps';
import * as peopleThread from './people/people-thread-steps';
import * as peopleSearch from './people/people-search-steps';
import * as peopleGuidIds from './people/people-guid-ids-steps';
import * as peopleLive from './people/people-live-steps';
import * as peopleGroup from './people/people-group-steps';
import * as peopleDetails from './people/people-details-steps';
import * as ideaBrowser from './ideas/idea-browser-steps';
import * as docsPages from './docs/docs-pages-steps';
import * as docsDoc from './docs/docs-doc-steps';
import * as docsNameVersion from './docs/docs-name-version-steps';
import * as docsEditor from './docs/docs-editor-steps';
import * as docsClio from './docs/docs-clio-steps';
import * as docsReviewNotes from './docs/docs-review-notes-steps';
import * as docsRestoreVersion from './docs/docs-restore-version-steps';
import * as docsSettings from './docs/docs-settings-steps';
import * as docsUsage from './docs/docs-usage-steps';
import * as docsLinks from './docs/docs-links-steps';
import * as milestonesPagination from './project/milestones-pagination-steps';
import * as projectsListWorkspace from './project/projects-list-workspace-steps';
import * as ideaCreate from './ideas/idea-create-steps';
import * as ideaConversation from './ideas/idea-conversation-steps';
import * as ideaPlan from './ideas/idea-plan-steps';
import * as ideaSearch from './ideas/idea-search-steps';
import * as ganttSearch from './gantt/gantt-search-steps';
import * as ganttFailedLoad from './gantt/gantt-failed-load-steps';
import * as calendarPage from './calendar/calendar-page-steps';
import * as calendarEditSheet from './calendar/calendar-edit-sheet-steps';
import * as calendarDrag from './calendar/calendar-drag-steps';
import * as calendarAddIssue from './calendar/calendar-add-issue-steps';
import * as calendarShared from './calendar/calendar-shared-steps';
import * as workflowEditor from './workflows/workflow-editor-steps';
import * as workflowRuns from './workflows/workflow-runs-steps';

export default function (assert) {
	let modules = new Array(
		signIn,
		formField,
		navigation,
		issueCreate,
		date, updateIssueStatus, mirageServerConfig, createListOfFactory, signout, globalSearch, filterIssuesBoard, redirectToSocialLinks, checkIssuesListIssueToday, searchIssueFromIssueToday, selectIssueFromIssueToday, projectCreate, projectSearchFromList, selectAndNavigateToProject, renderListOfIssues, issueSearchFromList, ezSearchIssueList, commentOnIssue, createConversation, addCommentOnConversation, setModel, navigateToUserProfile, selectProjectFromHeader, addAProjectMember, editIssue, setMilestoneIssues, logTimeForIssue, estimateTimeForIssue, verifyLatestProjects, verifyLatestIssues, navigateToLatestProject, navigateToLatestIssue, navigateToMostWorkedMember, verifyRecentActivities, renderListOfUsers, searchUserFromList, navigateToUser, changeUserAccountStatus, createUser, changeMultipleUserAccountStatus, checkPaginationFunctionalityOfUser, sortUsers, renderRoles, updateFactoryField, searchRole, editRoleFields, inlineEditing, enterDataIntoDifferentFields, checkFieldData, createRole, renderPermissions, setRequestQuery, deleteMemberFromProject, timezoneChange, massUpdateIssues, listSteps, renderListOfNotifications, markReadNotifications, openIssueFromNotification, filterIssuesRecentIssues, loadMoreIssues, yaddaContextSteps, widgets, issueDetailsPanel, hermesLive, settingsArea, issueTypes, issueStatuses, services, emailSettings, developerComponentLibrary, conversationBrowser, peopleBrowser, peopleThread, peopleLive, peopleSearch, peopleGuidIds, peopleGroup, peopleDetails, ideaBrowser, docsPages, docsDoc, docsNameVersion, docsEditor, docsClio, docsReviewNotes, docsRestoreVersion, docsSettings, docsUsage, docsLinks, milestonesPagination, projectsListWorkspace, ideaCreate, ideaConversation, ideaPlan, ideaSearch, ganttSearch, ganttFailedLoad, calendarPage, calendarEditSheet, calendarDrag, calendarAddIssue, calendarShared, workflowEditor, workflowRuns, roleBrowser, userBrowser, deleteRole);
	let assertion = assert;
    let ctx = new Context();
    let dictionary = new yadda.Dictionary()
        .define('num', /(\d+)/, yadda.converters.integer)
        .define('list', /([^\u0000]*)/, yadda.converters.list)
        .define('table', /([^\u0000]*)/, yadda.converters.table);

    let yaddaa = yadda.localisation.default.library(dictionary);
    for (let i = 0; i < modules.length; i++) {
        let curr_module = modules[i];
        let givenArray = (typeof curr_module.given === 'function') ? curr_module.given() : '';
        let whenArray = (typeof curr_module.when === 'function') ? curr_module.when() : '';
        let thenArray = (typeof curr_module.then === 'function') ? curr_module.then() : '';
        for (let j = 0; j < givenArray.length; j++) {
            let given = givenArray[j];
            let givenKey = Object.keys(given)[0];
            let givenFunc = given[givenKey];
            yaddaa.given(givenKey, givenFunc(assertion, ctx));
        }
        for (let j = 0; j < whenArray.length; j++) {
            let when = whenArray[j];
            let whenKey = Object.keys(when)[0];
            let whenFunc = when[whenKey];
            yaddaa.when(whenKey, whenFunc(assertion, ctx));
        }
        for (let j = 0; j < thenArray.length; j++) {
            let then = thenArray[j];
            let thenKey = Object.keys(then)[0];
            let thenFunc = then[thenKey];
            yaddaa.then(thenKey, thenFunc(assertion, ctx));
        }

    }
    return yaddaa;
}
