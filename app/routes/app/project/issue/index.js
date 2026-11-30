/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import App from "prometheus/routes/app";
import { service } from '@ember/service';
import { hashSettled } from 'rsvp';
import extractHashSettled from "prometheus/utils/rsvp/extract-hash-settled";

import UrlState from 'prometheus/utils/state/url-state';
import { objectAt } from 'prometheus/utils/array/object-at';
/**
 * The issues route
 *
 * @class Index
 * @namespace Prometheus.Routes
 * @module App.Project.Issue
 * @extends App
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class IssueIndexRoute extends App {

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
     * Loads the ezSearch schema of the issues.
     *
     * @property querySchema
     * @type Prometheus.Services.QuerySchemaService
     * @private
     */
    @service('query-schema') querySchema;

    /**
     * We need to reload the model as the values related ot the page's data are
     * changed so we are relying on the queryParams provided by Ember to reload
     * the model as the following parameter are changed.
     *
     * @property queryParams
     * @type Object
     * @for Index
     * @private
     */
    queryParams = {
        sort:{
            refreshModel:true,
        },
        order:{
            refreshModel:true,
        },
        page:{
            refreshModel:true,
        },
        query:{
            refreshModel:true,
        },
        issue:{
            refreshModel:false,
        }
    };

    /**
     * The field on which we want to sort by default
     *
     * @property sort
     * @type String
     * @for Index
     * @private
     */
    sort = 'Issue.issueNumber';

    /**
     * The order in which to sort by
     *
     * @property order
     * @type String
     * @for Index
     * @private
     */
    order = 'desc';

    /**
     * The default page that we need to load
     *
     * @property page
     * @type Integer
     * @for Index
     * @private
     */
    page = 1;

    /**
     * The default query that we need to load
     *
     * @property query
     * @type String
     * @for Index
     * @private
     */
    query = '';

    /**
     * These are the saved searches related to the issues
     *
     * @property savedsearches
     * @type Prometheus.Models.Savedsearch
     * @for Index
     * @private
     */
    savedsearches = null;

    /**
     * The current user
     *
     * @property currentUser
     * @type Prometheus.Models.User
     * @for Index
     * @private
     */
    @service currentUser;

    /**
     * The saved search calls
     *
     * @property savedSearch
     * @type Prometheus.Services.SavedSearchService
     * @private
     */
    @service('saved-search') savedSearch;

    /**
     * In this hook we're loading list of issue statuses and types available in the project.
     *
     * @method beforeModel
     * @protected
     */    
    async beforeModel() {
        let _self = this;
        let projectId = this.trackedProject.getProjectId();
        let projectOptions = {
            query: '(Project.id : '+projectId+')',
            rels: 'issuetypes,issuestatuses',
            limit: -1
        }

        const project = await this.store.query('project', projectOptions).catch(error => 
            _self.errorManager.handleError(error, { moduleName: "project" })
        );

        const projectData = objectAt(project, 0);
        if (projectData) {
            _self.issueTypes = projectData.get('issuetypes');
            _self.issueStatuses = projectData.get('issuestatuses');
        }

        const milestoneOptions = {
            query: `(projectId : ${projectId})`,
            fields: 'Milestone.name',
            sort: 'Milestone.dateCreated',
            order: 'DESC',
            limit: -1
        };

        const milestones = await this.store.query('milestone', milestoneOptions).catch(error =>
            _self.errorManager.handleError(error, { moduleName: "milestone" })
        );
        _self.milestones = milestones?.slice() || [];
    }

    /**
     * The model for this route
     *
     * @method model
     * @param params
     * @return Prometheus.Models.Issue
     * @private
     */
    model(params) {
        Logger.debug('AppIssueRoute::model()');
        Logger.debug(params);
        let _self = this;

        let query = null;

        // Load the data if are passed via the parameter
        if(params.sort){
            this.sort = params.sort;
        }
        if(params.order){
            this.order = params.order;
        }
        if(params.query === ''){
            this.query = null;
        } else if(params.query){
            query = params.query;
            this.query = params.query;
        }
        if(params.page){
            this.page = params.page;
        }

        // Get the projectId from the parent
        let projectId = this.trackedProject.getProjectId();
        Logger.debug('ProjectId : '+projectId);

        // Make sure that projectId is set for every query
        if(query === null){
            query = '(Issue.projectId : '+projectId+')';
        }
        else{
            query = '(('+query+') AND (Issue.projectId : '+projectId+'))';
        }
        Logger.debug(query);
        // Prepare the options
        let options = {
            query: query,
            rels: 'ownedBy,assignedTo,issuemilestone,project,createdBy,modifiedBy,reportedBy,issuetype,issuestatus,parentissue',
            sort: this.sort,
            order: this.order,
            page: this.page,
        };

        // Retrieve the data
        let data = this.store.query('issue',options).catch((error) =>{
            _self.errorManager.handleError(error, {
                moduleName: "issue"
            });
        });

        return data;
    }

    /**
     * This function is called by Ember after the model function
     * has been called, we are using this function to return
     * Promises so that the route can wait until this data has been
     * retrieved.
     *
     * @method afterModel
     * @protected
     */
    afterModel(){
        let _self = this;
        let projectId = _self.trackedProject.getProjectId();
        
        return hashSettled({
            savedsearches: _self.savedSearch.load('issue', projectId),
            schema: _self.querySchema.load('Issue', { projectId }),
        }).then(function(results){
            if (results.schema.state === 'rejected') {
                _self.errorManager.handleError(results.schema.reason, { moduleName: "issue" });
            }
            let data = extractHashSettled(results);
            _self.savedsearches = data.savedsearches;
            _self.schema = Array.isArray(data.schema) ? null : data.schema;
        }).catch((error) =>{
            _self.errorManager.handleError(error, {
                moduleName: "issue"
            });
        });

    }

    /**
     * This function is called by the route when it has created the controller and
     * the controller is ready to be setup with any data that we may need. We are
     * using this function in order to bind the model of the route to the model
     * of the controller.
     *
     * The setup controller is only called once and if the model is changed Ember
     * reflects the change in the controller as well.
     *
     * @method setupController
     * @param {Prometheus.Controllers.Issue} controller The controller object for the issues
     * @param {Prometheus.Models.Issue} model The model that is created by this route
     * @private
     */
    setupController(controller,model) {
        let savedSearch = this.store.createRecord('savedsearch');
        controller.set('newSavedsearch',savedSearch);
        controller.set('savedsearches',this.savedsearches);
        controller.set('querySchema',this.schema);
        controller.set('model',model);
        controller.set('query',this.query);
        controller.set('sort',this.sort);
        controller.set('order',this.order);
        controller.set('page',this.page);
        controller.set('issueTypes',this.issueTypes);
        controller.set('issueStatuses',this.issueStatuses);
        controller.set('milestones',this.milestones);
        controller.registerIssuePreview();
        controller.loadTags(model);
        controller.showIssueFromUrl(controller.issue);

        if(controller.searchId && this.savedsearches) {
            controller.set('activeSearch', this.savedsearches.find(search => search.id === controller.searchId) || null);
        }
    }

    /**
     * This function is called by the route when it is exiting.
     *
     * @method resetController
     * @param {Prometheus.Controllers.Issue} controller The controller object for the issues
     * @param {boolean} isExiting Whether the route is exiting
     * @private
     */
    resetController(controller, isExiting) {
        if (isExiting) {
            controller.unregisterIssuePreview();
            controller.selectedIssue = null;
            controller.quickViewOrder = [];
            controller.selection.clear();
            UrlState.resetController(controller);
        }
    }
}
