/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import EmberObject from '@ember/object';

/**
 * The meta is the main object storing the different types of metadata that the
 * application makes use of
 *
 * @class Metadata
 * @namespace Prometheus.Utils
 * @module Metadata
 * @extends Ember.Object
 * @author Hammad Hassan <gollomer@gmail.com>
 * @todo Allow the metadata to be retrived from the server
 */
export default class MetadataMetadata extends EmberObject {

    /**
     * The list of modules in the system and their default behaviors
     *
     * @property modules
     * @type Object
     * @for Metadata
     * @private
     */
    static MODULES = {
        "dashboard":{
            "nav": true,
        },
        "project":{
            "nav": true,
        },
        "issue":{
            "nav": true,
        },
        "conversation":{
            "nav": true,
        },
        "users":{
            "nav": true
        },
        "roles": {
            "nav": true
        },
        "workflow":{
            "nav": true,
        },
        "report":{
            "nav": true,
        },
        "timelog":{
            "nav": true,
        },
        "calendar":{
            "nav": true,
        },
        "wiki":{
            "nav": true,
        }
    };

    /**
     * The metadata for the views in the sysetm. I want to built all the views via
     * metadata, this allow me to built very extendible views and application in
     * return.
     *
     * @property views
     * @type Object
     * @for Metadata
     * @private
     */
    static VIEWS = {
        Navigation: {
            items: {
                Dashboard: {
                    label: 'views.nav.menu.dashboard.label',
                    icon: 'dashboard',
                    route: 'app',
                    anchorRoute: '',
                    projectRelated: false,
                    order: 1
                },
                Project: {
                    label: 'views.nav.menu.project.label',
                    icon: 'briefcase',
                    route: 'app.projects',
                    anchorRoute: 'project',
                    projectRelated: false,
                    order: 2
                },
                Workspaces: {
                    label: 'views.nav.menu.project.workspaces',
                    icon: 'cubes',
                    route: 'app.workspaces',
                    anchorRoute: 'workspace',
                    projectRelated: false,
                    aclContext: 'workspace.read',
                    order: 3
                },
                Overview: {
                    label: 'views.nav.menu.overview.label',
                    icon: 'bullseye',
                    route: 'app.project.index',
                    anchorRoute: '',
                    projectRelated: true,
                    order: 4
                },
                Issue: {
                    label: 'views.nav.menu.issue.label',
                    icon: 'tasks',
                    route: 'app.project.issue',
                    anchorRoute: 'issue',
                    projectRelated: true,
                    order: 5
                },
                Board: {
                    label: 'views.nav.menu.board.label',
                    icon: 'columns',
                    route: 'app.project.board',
                    anchorRoute: 'board',
                    projectRelated: true,
                    order: 6
                },
                Gantt: {
                    label: 'views.nav.menu.gantt.label',
                    icon: 'calendar',
                    route: 'app.project.gantt',
                    anchorRoute: 'gantt',
                    projectRelated: true,
                    order: 7
                },
                Calendar: {
                    label: 'views.nav.menu.calendar.label',
                    icon: 'calendar-o',
                    route: 'app.project.calendar',
                    anchorRoute: 'calendar',
                    projectRelated: true,
                    order: 8
                },
                Docs: {
                    label: 'views.nav.menu.docs.label',
                    icon: 'book',
                    route: 'app.project.docs',
                    anchorRoute: 'docs',
                    projectRelated: true,
                    aclContext: 'doc.read',
                    order: 9
                },
                Conversation: {
                    label: 'views.nav.menu.conversation.label',
                    icon: 'comments',
                    route: 'app.project.conversation',
                    anchorRoute: 'conversations',
                    projectRelated: true,
                    order: 10
                },
                Idea: {
                    label: 'views.nav.menu.idea.label',
                    icon: 'lightbulb-o',
                    route: 'app.project.idea',
                    anchorRoute: 'idea',
                    projectRelated: true,
                    aclContext: 'idea.read',
                    order: 11
                },
                Workspace: {
                    label: 'views.nav.menu.workspace.label',
                    icon: 'cubes',
                    route: 'app.workspace',
                    anchorRoute: 'workspace',
                    projectRelated: true,
                    workspaceRelated: true,
                    order: 12
                },
                ProjectSettings: {
                    label: 'views.nav.menu.projectSettings.label',
                    icon: 'cogs',
                    route: 'app.project.settings',
                    anchorRoute: 'settings',
                    projectRelated: true,
                    aclContext: 'projectai.read',
                    order: 13
                }
            },
            adminItems: {
                Users: {
                    label: 'views.nav.menu.user.label',
                    icon: 'users',
                    route: 'app.user',
                    anchorRoute: 'user',
                    aclContext: 'user.read',
                    projectRelated: false,
                },
                Roles: {
                    label: 'views.nav.menu.role.label',
                    icon: 'key',
                    route: 'app.role',
                    anchorRoute: 'role',
                    aclContext: 'role.read',
                    projectRelated: false,
                },
                Agents: {
                    label: 'views.nav.menu.agent.label',
                    icon: 'bolt',
                    route: 'app.agent',
                    anchorRoute: 'agent',
                    aclContext: 'agent.read',
                    projectRelated: false,
                },
                Workflows: {
                    label: 'views.nav.menu.workflow.label',
                    icon: 'plug',
                    route: 'app.workflow',
                    anchorRoute: 'workflow',
                    aclContext: 'workflow.read',
                    projectRelated: false,
                },
                Settings: {
                    label: 'views.nav.menu.settings.label',
                    icon: 'cogs',
                    route: 'app.settings',
                    anchorRoute: 'settings',
                    aclContext: 'setting.read',
                    projectRelated: false,
                }
            },
            footItems: {
                Developer: {
                    label: 'views.nav.menu.developer.label',
                    icon: 'code',
                    route: 'app.developer.components',
                    anchorRoute: 'developer/components',
                    aclContext: 'setting.read',
                    projectRelated: false,
                }
            },
            settingsItems: {
                projects: {
                    label: 'views.nav.menu.settings.group.projects',
                    items: {
                        IssueTypes: {
                            label: 'views.nav.menu.settings.issueTypes.label',
                            icon: 'tags',
                            route: 'app.settings.issue-types',
                            aclContext: 'setting.read'
                        },
                        IssueStatuses: {
                            label: 'views.nav.menu.settings.issueStatuses.label',
                            icon: 'flag',
                            route: 'app.settings.issue-statuses',
                            aclContext: 'setting.read'
                        }
                    }
                },
                system: {
                    label: 'views.nav.menu.settings.group.system',
                    items: {
                        Email: {
                            label: 'views.nav.menu.settings.email.label',
                            icon: 'envelope',
                            route: 'app.settings.email',
                            aclContext: 'setting.read'
                        },
                        Limits: {
                            label: 'views.nav.menu.settings.limits.label',
                            icon: 'sliders',
                            route: 'app.settings.limits',
                            aclContext: 'setting.read'
                        },
                        Services: {
                            label: 'views.nav.menu.settings.services.label',
                            icon: 'plug',
                            route: 'app.settings.services',
                            aclContext: 'serviceclient.read'
                        }
                    }
                }
            },
            projectSettingsItems: {
                project: {
                    label: 'views.app.project.settings.group.project',
                    items: {
                        Ai: {
                            label: 'views.app.project.settings.ai.navLabel',
                            icon: 'bolt',
                            route: 'app.project.settings.ai',
                            aclContext: 'projectai.read'
                        }
                    }
                }
            }
        },
        Project:{
            search: {
                module: 'Project',
                textField: 'Project.name',
                fields: {
                    'Project.name': { label: 'views.app.project.filter.name', type: 'text', aliases: ['name'] },
                    'Project.shortCode': { label: 'views.app.project.filter.shortCode', type: 'text', aliases: ['code'] },
                    'Project.status': {
                        label: 'views.app.project.filter.status',
                        type: 'enum',
                        aliases: ['status'],
                        values: { source: 'translation', key: 'views.app.project.lists.status' }
                    },
                    'Project.workspace': {
                        label: 'views.app.project.filter.workspace',
                        type: 'text',
                        aliases: ['workspace']
                    },
                    'manager.name': {
                        label: 'views.app.project.filter.manager',
                        type: 'user',
                        aliases: ['manager'],
                        values: { source: 'users' }
                    }
                }
            },
            list: {
                fields:{
                    name:{
                        fieldName: 'name',
                        label: 'view.projects.list.name',
                        type: 'text',
                        sort:true,
                        sortPriority:1,
                        link:true,
                    },
                    shortCode:{
                        fieldName: 'shortCode',
                        type: 'text',
                        label: 'view.projects.list.shortcode',
                        sort:true,
                    },
                    dateCreated:{
                        fieldName: 'dateCreated',
                        type: 'datetime',
                        label: 'view.projects.list.dateCreated',
                        sort:true,
                    },
                    dateModified:{
                        fieldName: 'dateModified',
                        type: 'text',
                        label: 'view.projects.list.dateCreated',
                        sort:true,
                    },
                    notes:{
                        fieldName: 'notes',
                        type: 'textarea',
                        label: 'view.projects.list.notes',
                        sort:false,
                        length:50
                    }
                }
            },
            create:{
                buttons:{
                    inline: {
                        save:{
                            name:"save",
                            event:"onSave",
                            label:"global.form.save"
                        },
                        cancel:{
                            name:"cancel",
                            event:"onCancel",
                            label:"global.form.cancel"
                        }
                    },
                    dropdown: {
                        group1:{
                            findDuplicate:{
                                name:"findDuplicate",
                                event:"onFindDuplicate",
                                label:"global.form.findDuplicate"
                            },
                            findDuplicate2:{
                                name:"findDuplicate",
                                event:"onFindDuplicate",
                                label:"global.form.findDuplicate"
                            }

                        },
                        group2:{
                            findDuplicate:{
                                name:"findDuplicate",
                                event:"onFindDuplicate",
                                label:"global.form.findDuplicate"
                            }
                        }
                    }
                },
                sections:{
                    section1:{
                        label: 'view.projects.create.section1',
                        style: 'grid',
                        fields:{
                            name : {
                                fieldName: "name",
                                label: "view.projects.create.name",
                                size: 'col-xs-6',
                                type: 'text',
                                required: true,
                                errorMsg: 'view.projects.create.name.error',
                                filter:'text'
                            },
                            shortCode:{
                                fieldName: "shortCode",
                                label: "view.projects.create.shortcode",
                                size: 'col-xs-6',
                                type: 'text',
                                help: 'view.projects.create.shortcode.help',
                                required: true,
                                errorMsg: 'view.projects.create.shortcode.error',
                                filter:'alphanumeric'
                            },
                            type:{
                                fieldName: "type",
                                binding: "model.type",
                                label: "view.projects.create.type",
                                size: 'col-xs-6',
                                type: 'multienum',
                                required: true,
                                errorMsg: 'view.projects.create.type.error',
                                options:[
                                    {label: "Software", value: 'software'},
                                    {label: "Civil", value: 'civil'}
                                ]
                            },
                        }
                    }
                }
            }
        },
        Workspace: {
            search: {
                module: 'Workspace',
                textField: 'Workspace.name',
                fields: {
                    'Workspace.name': { label: 'views.app.workspace.list.name', type: 'text', aliases: ['name'] },
                    'Workspace.shortCode': { label: 'views.app.workspace.list.shortCode', type: 'text', aliases: ['code'] }
                }
            }
        },
        Agent: {
            search: {
                module: 'Agent',
                textField: 'Agent.name',
                fields: {
                    'Agent.name': { label: 'views.app.agent.list.name', type: 'text', aliases: ['name'] },
                    'Agent.purpose': { label: 'views.app.agent.list.purpose', type: 'text', aliases: ['purpose'] },
                    'sponsor.name': {
                        label: 'views.app.agent.list.sponsor',
                        type: 'user',
                        aliases: ['sponsor'],
                        values: { source: 'users' }
                    }
                }
            }
        },
        Workflow: {
            search: {
                module: 'Workflow',
                textField: 'Workflow.name',
                fields: {
                    'Workflow.name': { label: 'views.app.workflow.list.name', type: 'text', aliases: ['name'] },
                    'Workflow.description': { label: 'views.app.workflow.list.description', type: 'text', aliases: ['description'] },
                    'Workflow.status': {
                        label: 'views.app.workflow.fields.status',
                        type: 'enum',
                        aliases: ['status'],
                        values: { source: 'translation', key: 'views.app.workflow.status' }
                    }
                }
            }
        },
        Issue: {
            search: {
                module: 'Issue',
                textField: 'Issue.subject',
                fields: {
                    'Issue.issueNumber': { label: 'views.app.issue.fields.issueNumber', type: 'number', aliases: ['number', '#'] },
                    'Issue.subject': { label: 'views.app.issue.fields.subject', type: 'text', aliases: ['subject'] },
                    'Issue.status': {
                        label: 'views.app.issue.fields.status',
                        type: 'enum',
                        aliases: ['status'],
                        values: { source: 'issueStatuses' }
                    },
                    'issuemilestone.name': {
                        label: 'views.app.issue.fields.milestoneId',
                        type: 'enum',
                        aliases: ['milestone'],
                        values: { source: 'milestones' }
                    },
                    'issuetype.name': {
                        label: 'views.app.issue.fields.typeId',
                        type: 'enum',
                        aliases: ['type'],
                        values: { source: 'issueTypes' }
                    },
                    'Issue.priority': {
                        label: 'views.app.issue.fields.priority',
                        type: 'enum',
                        aliases: ['priority', 'prio'],
                        values: { source: 'translation', key: 'views.app.issue.lists.priority' }
                    },
                    'tag.tag': {
                        label: 'views.app.issue.fields.tag',
                        type: 'enum',
                        aliases: ['tag'],
                        values: { source: 'tags' }
                    },
                    'Issue.startDate': { label: 'views.app.issue.fields.startDate', type: 'date', aliases: ['start'] },
                    'Issue.endDate': { label: 'views.app.issue.fields.endDate', type: 'date', aliases: ['end'] },
                    'parentissue.issueNumber': { label: 'views.app.issue.fields.parent', type: 'number', aliases: ['parent'] },
                    'assignedTo.name': {
                        label: 'views.app.issue.fields.assignee',
                        type: 'user',
                        aliases: ['assignee'],
                        values: { source: 'members' }
                    },
                    'ownedBy.name': {
                        label: 'views.app.issue.fields.owner',
                        type: 'user',
                        aliases: ['owner'],
                        values: { source: 'members' }
                    },
                    'reportedBy.name': {
                        label: 'views.app.issue.fields.reportedBy',
                        type: 'user',
                        aliases: ['reporter'],
                        values: { source: 'members' }
                    }
                }
            }
        },
        TaskBoard: {
            search: {
                extends: 'Issue',
                exclude: ['issuemilestone.name', 'tag.tag'],
                excludeReason: 'views.app.board.searchExcluded'
            }
        },
        Idea: {
            search: {
                module: 'Idea',
                textField: 'Idea.title',
                fields: {
                    'Idea.title': { label: 'views.app.idea.fields.title', type: 'text', aliases: ['title'] },
                    'Idea.description': { label: 'views.app.idea.fields.descriptionLabel', type: 'text', aliases: ['description'] },
                    'Idea.status': {
                        label: 'views.app.idea.fields.status',
                        type: 'enum',
                        aliases: ['status'],
                        values: { source: 'translation', key: 'views.app.idea.status' }
                    },
                    'createdBy.name': {
                        label: 'views.app.idea.fields.creator',
                        type: 'user',
                        aliases: ['creator', 'author'],
                        values: { source: 'members' }
                    },
                    'Idea.dateCreated': { label: 'views.app.idea.fields.dateCreated', type: 'date', aliases: ['created'] },
                    'Idea.dateModified': { label: 'views.app.idea.fields.dateModified', type: 'date', aliases: ['updated'] }
                }
            }
        },
        Conversationroom: {
            search: {
                module: 'Conversationroom',
                textField: 'Conversationroom.subject',
                fields: {
                    'Conversationroom.subject': { label: 'views.app.conversation.fields.subject', type: 'text', aliases: ['subject'] },
                    'Conversationroom.description': { label: 'views.app.conversation.fields.description', type: 'text', aliases: ['description'] },
                    'Conversationroom.roomType': {
                        label: 'views.app.conversation.fields.roomType',
                        type: 'enum',
                        aliases: ['type'],
                        values: { source: 'translation', key: 'views.app.conversation.lists.roomType' }
                    },
                    'Conversationroom.issueNumber': { label: 'views.app.conversation.fields.issueNumber', type: 'number', aliases: ['issue'] },
                    'Conversationroom.dateCreated': { label: 'views.app.conversation.fields.dateCreated', type: 'date', aliases: ['created'] },
                    'Conversationroom.dateModified': { label: 'views.app.conversation.fields.dateModified', type: 'date', aliases: ['updated'] },
                    'createdBy.name': {
                        label: 'views.app.conversation.fields.creator',
                        type: 'user',
                        aliases: ['creator', 'author'],
                        values: { source: 'members' }
                    },
                    'tag.tag': {
                        label: 'views.app.conversation.fields.tag',
                        type: 'enum',
                        aliases: ['tag'],
                        values: { source: 'tags' }
                    },
                    'votes.createdUser': {
                        label: 'views.app.conversation.fields.likedBy',
                        type: 'user',
                        aliases: ['liked', 'likes'],
                        values: { source: 'members', value: 'id', currentUserFirst: true }
                    }
                }
            }
        },
        Role: {
            search: {
                module: 'Role',
                textField: 'Role.name',
                fields: {
                    'Role.name': { label: 'views.app.role.fields.name', type: 'text', aliases: ['name'] },
                    'Role.description': { label: 'views.app.role.fields.description', type: 'text', aliases: ['description'] }
                }
            }
        },
        User: {
            search: {
                module: 'User',
                textField: 'User.name',
                fields: {
                    'User.name': { label: 'views.app.user.filter.name', type: 'text', aliases: ['name'] },
                    'User.email': { label: 'views.app.user.filter.email', type: 'text', aliases: ['email'] },
                    'User.accountStatus': {
                        label: 'views.app.user.filter.accountStatus',
                        type: 'enum',
                        aliases: ['status'],
                        values: { source: 'translation', key: 'views.app.user.accountStatus' }
                    },
                    'User.dateJoined': { label: 'views.app.user.filter.dateJoined', type: 'date', aliases: ['joined'] },
                    'User.lastActivityAt': { label: 'views.app.user.filter.lastActivityAt', type: 'date', aliases: ['active'] }
                }
            }
        },
        Dashboard:{
            widgets: {
                recentIssues: {
                    model: 'issue',
                    options: {
                        query: "((Issue.projectId CONTAINS ```MY_PROJECTS```) AND (Issue.dateModified <: ```NOW```))",
                        rels : 'project',
                        sort: "Issue.dateModified",
                        order: 'DESC',
                        limit: 5
                    },
                    pageSize: 5,
                    fields: ['issueNumber', 'subject', 'status', {label: 'project', valueKey: 'project.name'}, 'startDate', 'endDate'],
                    translationKey: 'views.app.issue.fields',
                    searchFields: ['issueNumber', 'subject', 'project.name'],
                    useLazyLoading: true,
                    filters: ["assignedToMe", "inProgressIssues"]
                },
                activeMilestones: {
                    model: 'milestone',
                    options: {
                        query: "((Milestone.projectId CONTAINS ```MY_PROJECTS```) AND (Milestone.status : in_progress))",
                        rels : 'project',
                        sort: "Milestone.endDate",
                        order: 'DESC',
                        limit: 5
                    },
                    pageSize: 5,
                    fields: ['name', {label: 'project', valueKey: 'project.name'}, 'status', 'overview'],
                    translationKey: 'views.app.milestone.fields',
                    searchFields: ['name', 'project.name'],
                    useLazyLoading: true
                },
                weeklyActivities: {
                    model: 'activity',
                    options: {
                        query: "((Activity.dateCreated BETWEEN ```WEEK_START``` AND ```WEEK_END```) AND ((Activity.relatedTo : issue) OR (Activity.relatedTo : project)))",
                        sort: "Activity.dateCreated",
                        order: "DESC",
                        rels: 'project,issue',
                        limit: -1
                    },
                    fields: ['subject', 'createdUser', 'dateCreated'],
                    translationKey: 'views.app.activity.fields',
                    searchFields: ['subject', 'createdUser'],
                    useLazyLoading: true
                },
                weeklyIssueTimelogs: {
                    model: 'issue',
					options: {
						query: "((Issue.startDate <: ```WEEK_END```) AND (Issue.endDate >: ```WEEK_START```))",
						rels: 'spent,estimated',
                        sort: "Issue.dateModified",
                        order: 'DESC',
						limit: -1
					},
                    fields: ['issueNumber', 'subject', 'spent', 'estimated', 'status', 'project'],
                    translationKey: 'views.app.widgets.weeklyIssueTimelogs.fields',
                    usePagination: true,
                    searchFields: ['issue.issueNumber', 'issue.subject', 'projectShortcode'],
                    filters: ["myTimeLogs"]
                },
                weeklyConversations: {
                    model: 'comment',
                    options: {
                        sort: 'Comment.dateCreated',
                        query: "((Comment.dateCreated BETWEEN ```WEEK_START``` AND ```WEEK_END```) AND (Comment.relatedTo : conversationrooms))",
                        order: 'DESC',
                        rels: 'conversationRoom,issue',
                        limit: -1
                    },
                    fields: ['comment'],
                    translationKey: 'views.app.widgets.recentConversations.fields',
                    searchFields: ['comment'],
                    usePagination: true
                }
            }
        }
    };

    /**
     * This variable store the business logic for the system, although the basic
     * application behavior would be hard coded and would not work through the
     * definitions in this object. However, hard coding the business logic
     * makes us compromise the flexibility that we would otherwise have. This
     * is where the businessLogic meta comes into play, this logic will be
     * executed by the application and thus would allow us to extend the
     * application behavior. All good but this is complex so will come later :)
     *
     * @property businessLogic
     * @type Object
     * @for Metadata
     * @private
     * @todo Yet to be implemented :D
     */
    static BUSINESS_LOGIC = {};

    /**
     * The shared modules definition. It lives on the class, as it did on the prototype of the
     * classic object, so every instance (and anyone extending it at runtime) sees the same object.
     *
     * @property modules
     * @type Object
     * @for Metadata
     * @private
     */
    get modules() {
        return MetadataMetadata.MODULES;
    }

    /**
     * The shared views definition (see modules)
     *
     * @property views
     * @type Object
     * @for Metadata
     * @private
     */
    get views() {
        return MetadataMetadata.VIEWS;
    }

    /**
     * The shared business logic definition (see modules)
     *
     * @property businessLogic
     * @type Object
     * @for Metadata
     * @private
     */
    get businessLogic() {
        return MetadataMetadata.BUSINESS_LOGIC;
    }

    /**
     * This function is used to retrieve the metadata for the different views in the
     * system. Labels are translation keys; they are translated where they are shown.
     *
     * @method getViewMeta
     * @param {String} module  The module for which we have to retrieve the meta
     * @param {String} view The view of the module whose meta is required
     * @return {Object} metadata The requested metadata
     */
    getViewMeta(module,view) {
        if (this.views[module] !== undefined && this.views[module][view] !== undefined)
        {
            let meta = this.views[module][view];
            return meta;
        }
        return false;
    }
}
