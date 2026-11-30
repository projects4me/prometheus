/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from "prometheus/routes/app";
import { action } from '@ember/object';
import { service } from '@ember/service';

import { objectAt } from 'prometheus/utils/array/object-at';
/**
 * The wiki route
 *
 * @class Index
 * @namespace Prometheus.Routes
 * @module App.Project
 * @extends App
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class ProjectIndexRoute extends App {
    /**
     * The trackedProject service provides id of the selected project.
     *
     * @property trackedProject
     * @type Ember.Service
     * @for Project
     * @private
     */
    @service trackedProject;

    /**
     * Batches the overview's queries into one bulk request.
     *
     * @property bulk
     * @type Ember.Service
     * @private
     */
    @service bulk;

    /**
     * Query params that the route supports.
     * 
     * @property queryParams
     * @type Array
     * @for AppProjectIndexRoute
     * @public
     */
    queryParams = {
        s_id: {
            refreshModel: false
        }
    };

    /**
     * The model hook for this route used for fetching required data.
     *
     * @method model
     * @protected
     */
    async model() {
        Logger.debug('AppProjectIndexRoute::model');
        let _self = this;
        let projectId = _self.trackedProject.getProjectId();

        Logger.debug(projectId);

        let _projectOptions = {
            query: "(Project.id : " + projectId + ")",
            rels: 'members,createdBy,memberships,manager,workspace',
            order: 'ASC',
            limit: -1
        };

        let _conversationOptions = {
            query: `(Conversationroom.projectId : ${projectId})`,
            sort: "Conversationroom.dateModified",
            order: 'DESC',
            limit: 5
        };

        let _activityOptions = {
            // Retrieving the activities related to a project
            query: "((Activity.relatedId : " + projectId + ") AND (Activity.relatedTo : project))",
            sort: "Activity.dateCreated",
            order: 'DESC',
            // Get all the activities
            limit: -1
        };

        let _issueOptions = {
            query: "(Issue.projectId : " + projectId + ")",
            sort: "Issue.dateModified",
            order: 'DESC',
            rels: 'estimated,spent,project',
            limit: -1
        };

        // Every milestone, light: only the chart's dropdown reads it; the box pages its own milestones
        let _milestoneOptions = {
            query: "(Milestone.projectId : " + projectId + ")",
            fields: 'Milestone.id,Milestone.name,Milestone.dateCreated',
            limit: -1
        };

        // One bulk request; a failed item leaves its box empty, only a failed project is an error
        let results = await _self.bulk.query([
            { id: 'project', modelName: 'project', query: _projectOptions },
            { id: 'milestones', modelName: 'milestone', query: _milestoneOptions },
            { id: 'activities', modelName: 'activity', query: _activityOptions },
            { id: 'issues', modelName: 'issue', query: _issueOptions },
            { id: 'conversations', modelName: 'conversationroom', query: _conversationOptions }
        ]);

        if (results.project.error) {
            _self.errorManager.handleError(results.project.error, {
                moduleName: "project"
            });
            return undefined;
        }

        return Object.fromEntries(Object.entries(results).map(([key, result]) => [key, result.records ?? []]));
    }
    /**
     * The setup controller function that will be called every time the user visits
     * the route, this function is responsible for loading the required data
     *
     * @method setupController
     * @param {Prometheus.Controllers.Project} controller the controller object for this route
     * @private
     * @todo move the loading of related to afterModel
     */
    setupController(controller, model) {
        let projectId = this.trackedProject.getProjectId();
        let projectName = null;

        // Set project
        if (projectId !== null) {
            projectName = model.project.find((item) => item.id === projectId).get('name');
            controller.set('projectId', projectId);
            controller.set('projectName', projectName);
        }
        controller.set('model', objectAt(model.project, 0));

        // The controller is a singleton: start each project collapsed
        controller.showAllMembers = false;
        controller.aboutExpanded = false;

        // Set issues
        controller.set('issuetime', model.issues);

        this.loadActivities(model.activities, controller);
        controller.set('chartMilestones', model.milestones.slice());
        controller.setDefaultMilestoneForEstimatedSpentChart();

        // The first page of the box; a failed page shows its error and retry
        controller.milestoneList.reset();
        controller.milestonesPage = 1;
        // Highlight the s_id milestone once the first page has rendered; page changes do not
        controller.loadMilestonesPage(1).then(() => requestAnimationFrame(() => controller.highlightTargetMilestone()));
        controller.send('resetNewMilestone');
        controller.set('conversations', model.conversations);
    }

    /**
     * This function is used to set the activities to the project controller.
     * 
     * @param {Prometheus.Models.Activity} activities 
     * @param {Prometheus.Controller.Project} controller 
     */
    loadActivities(activities, controller) {
        let updatedActivities = {};
        // Group the activities with respect to the dateCreated
        activities.forEach(function (activity) {
            let dateCreated = activity.get('dateCreated').substring(0, 10);
            if (updatedActivities[dateCreated] !== undefined) {
                updatedActivities[dateCreated]['data'].push(activity);
            }
            else {
                updatedActivities[dateCreated] = { dateCreated: dateCreated, data: [activity] };
            }
        });
        controller.set('activities', updatedActivities);
    }
    /**
     * This event is triggered when user attempt to transition to another route. In this we're unloading
     * array of issue model from the ember store. Because when user will navigate from this route to
     * project/board route, where we're again fetching the issues against the same project, then store
     * will use the loaded issue models against the same xhr call and this makes board to render issues
     * lanes twice.
     * 
     * @event willTransition
     * @public
     */
    @action
    willTransition() {
        this.controller?.milestones?.forEach((milestone) => {
            let issues = milestone.issues.slice();
            issues.forEach((issue) => {
                issue.unloadRecord();
            });
        });

        this.controller?.issuetime?.forEach((issue) => {
            issue.unloadRecord();
        })
    }
}
