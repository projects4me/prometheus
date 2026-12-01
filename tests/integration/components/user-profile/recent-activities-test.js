/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';
import CurrentUserStub from '../../stub-services/current-user-stub';
import * as dates from 'prometheus/utils/date';

module('Integration | Component | user-profile/recent-activities', function (hooks) {
    setupRenderingTest(hooks);

    hooks.beforeEach(function () {
        this.owner.register('service:currentUser', CurrentUserStub);
    });

    test('it renders component without any activities', async function (assert) {
        await render(hbs`
            <UserProfile::RecentActivities
            />        
        `);

        assert.dom(this.element).hasText('No Activity Recorded');
    });

    test('it renders component with some activities', async function (assert) {
        let activities = [
            {
                "relatedTo": "project",
                "type": "updated",
                "dateCreated": "2022-09-28 05:57:50"
            },
            {
                "relatedTo": "issue",
                "type": "updated",
                "dateCreated": "2022-09-28 05:57:50"
            }
        ]

        let expectedAnswers = [
            {
                "activityBlockType": "project-updated",
                "icon": "bolt"
            },
            {
                "activityBlockType": "issue-updated",
                "icon": "pencil"
            }
        ]

        this.set('activities', activities);

        await render(hbs`
            <UserProfile::RecentActivities
                @activities={{this.activities}}
            />
        `);

        expectedAnswers.forEach((activity, i) => {
            let createdSince = dates.humanizeDuration(dates.diff(dates.now(), activities[i].dateCreated, undefined, { zone: 'UTC' }));
            let activityBlockSelector = `[data-activity-block-type="${activity.activityBlockType}"]`;
            assert.dom(activityBlockSelector).exists();
            assert.dom(`${activityBlockSelector} .app-ui-icon`).hasAttribute('data-icon', activity.icon);
            assert.dom(`${activityBlockSelector} [data-activity="dateCreated"]`).hasText(`${createdSince} ago`);
        });

    });
});
