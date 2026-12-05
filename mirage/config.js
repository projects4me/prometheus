import { createServer } from 'miragejs';
import { discoverEmberDataModels } from "ember-cli-mirage";
import Context from './yadda-context/context';
import ENV from "prometheus/config/environment";
import * as Activity from './route-handlers/activity';
import * as Bulk from './route-handlers/bulk';
import * as Chatroom from './route-handlers/chatroom';
import * as Comment from './route-handlers/comment';
import * as Conversationroom from './route-handlers/conversationroom';
import * as Conversationroomcount from './route-handlers/conversationroomcount';
import * as Converser from './route-handlers/converser';
import * as Dashboard from './route-handlers/dashboard';
import * as Issue from './route-handlers/issue';
import * as Search from './route-handlers/search';
import * as Issuestatus from './route-handlers/issuestatus';
import * as Issuetype from './route-handlers/issuetype';
import * as Membership from './route-handlers/membership';
import * as Userrole from './route-handlers/userrole';
import * as Milestone from './route-handlers/milestone';
import * as Project from './route-handlers/project';
import * as Role from './route-handlers/role';
import * as Serviceclient from './route-handlers/serviceclient';
import * as Serviceenrollment from './route-handlers/serviceenrollment';
import * as Serviceenrollmenttoken from './route-handlers/serviceenrollmenttoken';
import * as Savedsearch from './route-handlers/savedsearch';
import * as Systemnotification from './route-handlers/systemnotification';
import * as Systemnotificationrecipient from './route-handlers/systemnotificationrecipient';
import * as Tag from './route-handlers/tag';
import * as Repository from './route-handlers/repository';
import * as Workspace from './route-handlers/workspace';
import * as Workspacemember from './route-handlers/workspacemember';
import * as Workspacemilestone from './route-handlers/workspacemilestone';
import * as Tagged from './route-handlers/tagged';
import * as Timelog from './route-handlers/timelog';
import * as Token from './route-handlers/token';
import * as Translation from './route-handlers/translation';
import * as Upload from './route-handlers/upload';
import * as User from './route-handlers/user';
import * as Vote from './route-handlers/vote';
import * as Wiki from './route-handlers/wiki';
import * as Permission from './route-handlers/permission';
import * as Systemsetting from './route-handlers/systemsetting';
import * as Setting from './route-handlers/setting';
import * as Issuewatcher from './route-handlers/issuewatcher';
import * as Issuelink from './route-handlers/issuelink';
import * as Agent from './route-handlers/agent';
import * as AgentCatalog from './route-handlers/agent-catalog';
import * as Agentcredential from './route-handlers/agentcredential';
import * as Useridentity from './route-handlers/useridentity';
import * as Userskill from './route-handlers/userskill';
import * as Userqualification from './route-handlers/userqualification';
import * as Doc from './route-handlers/doc';
import * as Doccontent from './route-handlers/doccontent';
import * as Docversion from './route-handlers/docversion';
import * as Docassist from './route-handlers/docassist';
import * as Idea from './route-handlers/idea';
import * as Ideamessage from './route-handlers/ideamessage';
import * as Ideaplan from './route-handlers/ideaplan';
import * as Workflow from './route-handlers/workflow';
import * as Workflownode from './route-handlers/workflownode';
import * as Workflowedge from './route-handlers/workflowedge';
import * as Workflowrun from './route-handlers/workflowrun';
import * as Workflowreference from './route-handlers/workflowreference';
import * as Workflowevent from './route-handlers/workflowevent';
import * as Ideaplanissue from './route-handlers/ideaplanissue';
import * as Mnemosyne from './route-handlers/mnemosyne';

// ember-cli-mirage 3 starts Mirage with the default export and passes the app's store in config
export default function makeServer(config) {
    let finalConfig = {
        ...config,
        models: { ...discoverEmberDataModels(config.store), ...config.models },
        routes,
    };
    let server = createServer(finalConfig);
    return server;
}

function routes() {
    const ctx = new Context();
    this.urlPrefix = ENV.api.host;
    this.namespace = 'api/v' + ENV.api.version;
    this.environment = ENV.environment;

    /**Register routes */
    Activity.register(this, ctx);
    Bulk.register(this);
    Chatroom.register(this, ctx);
    Comment.register(this, ctx);
    Conversationroom.register(this, ctx);
    Conversationroomcount.register(this, ctx);
    Converser.register(this, ctx);
    Dashboard.register(this, ctx);
    Issue.register(this, ctx);
    Search.register(this, ctx);
    Issuestatus.register(this, ctx);
    Issuetype.register(this, ctx);
    Membership.register(this, ctx);
    Userrole.register(this, ctx);
    Milestone.register(this, ctx);
    Project.register(this, ctx);
    Role.register(this, ctx);
    Serviceclient.register(this, ctx);
    Serviceenrollment.register(this, ctx);
    Serviceenrollmenttoken.register(this, ctx);
    Savedsearch.register(this, ctx);
    Systemnotification.register(this, ctx);
    Systemnotificationrecipient.register(this, ctx);
    Tag.register(this, ctx);
    Repository.register(this, ctx);
    Workspace.register(this, ctx);
    Workspacemember.register(this, ctx);
    Workspacemilestone.register(this, ctx);
    Tagged.register(this, ctx);
    Timelog.register(this, ctx);
    Token.register(this, ctx);
    Translation.register(this);
    Upload.register(this, ctx);
    User.register(this, ctx);
    Vote.register(this, ctx);
    Wiki.register(this, ctx);
    Permission.register(this, ctx);
    Systemsetting.register(this, ctx);
    Setting.register(this, ctx);
    Issuewatcher.register(this, ctx);
    Issuelink.register(this, ctx);
    Agent.register(this);
    AgentCatalog.register(this);
    Agentcredential.register(this);
    Useridentity.register(this);
    Userskill.register(this);
    Userqualification.register(this);
    Doc.register(this);
    Doccontent.register(this);
    Docversion.register(this);
    Docassist.register(this, ctx);
    Idea.register(this, ctx);
    Ideamessage.register(this, ctx);
    Ideaplan.register(this, ctx);
    Workflow.register(this, ctx);
    Workflownode.register(this, ctx);
    Workflowedge.register(this, ctx);
    Workflowrun.register(this, ctx);
    Workflowreference.register(this, ctx);
    Workflowevent.register(this);
    Ideaplanissue.register(this, ctx);
    // Mnemosyne's own host (ENV.mnemosyne.url), not Gaia's
    Mnemosyne.register(this);
}