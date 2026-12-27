/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import config from './config/environment';
import EmberRouter from '@ember/routing/router';

class Router extends EmberRouter {
    location = config.locationType;
    rootURL = config.rootURL;
}

/*
 * This is the default router mapping
 */
Router.map(function() {
  this.route('index', { path: '/' });
  this.route('app',function() {
    this.route('index',{path:'/'});
    this.route('module',{path:':module'});
    this.route('projects',{path:'project'},function(){
        this.route('create');
        this.route('edit',{path:'/edit/:shortcode'});
    });
    this.route('workspaces',{path:'workspace'},function(){
        this.route('edit',{path:'/edit/:shortcode'});
    });
    this.route('workspace',{ path: "workspace/:shortcode" },function(){
        this.route('index',{path:'/'});
        this.route('runs');
        this.route('connection',{path:'connection/:connection_id'},function(){
            this.route('deliveries');
            this.route('inbox');
        });
        this.route('settings',function(){
            this.route('index',{path:'/'});
            this.route('projects');
            this.route('environment');
            this.route('agents');
            this.route('integrations');
            this.route('delete');
        });
    });
    this.route('project',{ path: "project/:shortcode" },function(){
        this.route('docs',function(){
            this.route('index',{path:'/'});
            this.route('usage',{path:'/ai-usage'});
            this.route('doc',{path:'/:doc_id'});
        });
        this.route('wiki',function(){
            this.route('index',{path:'/'});
            this.route('create');
            this.route('page',{path:'/:wiki_name'});
            this.route('edit',{path:'/edit/:wiki_name'});
        });
        this.route('conversation',{path:'conversations'},function(){
            this.route('index',{path:'/'});
            this.route('page',{path:'/:conversation_id'});
        });
        this.route('people',function(){
            this.route('index',{path:'/'});
            this.route('new',{path:'/new/:user_id'});
            this.route('thread',{path:'/:conversation_id'});
        });
        this.route('board');
        this.route('calendar');
        this.route('gantt');
        this.route('idea',function(){
            this.route('index',{path:'/'});
            this.route('create');
            this.route('page',{path:'/:idea_id'});
        });
        this.route('issue',function(){
            this.route('index',{path:'/'});
            this.route('create');
            this.route('page',{path:'/:issue_number'});
            this.route('edit',{path:'/edit/:issue_number'});
        });
        this.route('settings',function(){
            this.route('index',{path:'/'});
            this.route('ai');
        });
    });
    this.route('user',function(){
      this.route('index',{path:'/'});
      this.route('create');
      this.route('page',{path:'/:user_id'});
      this.route('management');
    });
    this.route('agent',function(){
      this.route('index',{path:'/'});
      this.route('create');
      this.route('tools');
      this.route('skills');
      this.route('page',{path:'/:agent_id'});
      this.route('edit',{path:'/edit/:agent_id'});
    });
    this.route('admin',function(){
        this.route('index',{path:'/'});
        this.route('create');
        this.route('page',{path:'/:user_id'});
        this.route('edit',{path:'/edit/:user_id'});
    });
    this.route('loading-assets', {path: '/loading-assets'});
    this.route('settings', function() {
      this.route('users');
      this.route('issue-types');
      this.route('issue-statuses');
      this.route('email');
      this.route('limits');
      this.route('services');
    });
    this.route('developer', function() {
      this.route('index', {path: '/'});
      this.route('components');
      this.route('component', {path: '/components/:name'});
    });
    this.route('workflow', function() {
      this.route('index', {path: '/'});
      this.route('create');
      this.route('page', {path: '/:workflow_id'});
      this.route('runs', {path: '/:workflow_id/runs'});
      this.route('run', {path: '/:workflow_id/run/:run_id'});
    });
    this.route('access-denied');
    this.route('role', function() {
      this.route('page', {path: '/:role_id'});
    });
  });
  this.route('signin', function() {});
  this.route('reset-password');
  this.route('auth-status');
  this.route('not-found', {path: '/*path'});
});

export default Router;
