import Service from '@ember/service';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';

/**
 * This service provides the breadcrumb for a given route.
 *
 * @class BreadCrumbService
 * @namespace Prometheus.Services
 * @extends Service
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class BreadCrumbService extends Service {

	/**
     * Router service for route information
	 * 
	 * @property router
	 * @type Ember.Service
	 * @public
	 */
	@service router;

	/**
	 * Tracked project service
	 * 
	 * @property trackedProject
	 * @type Ember.Service
	 * @public
	 */
	@service trackedProject;

    /**
     * Intl service for translations
     * 
     * @property intl
     * @type Ember.Service
     * @public
     */
    @service intl;

	/**
	 * Tracks dynamic titles set at runtime by record-detail routes (e.g. "#3518",
	 * a user's name).
	 *
	 * @property _dynamicTitles
	 * @type Object
	 * @private
	 */
	@tracked _dynamicTitles = {};

	/**
	 * Route metadata mapping for automatic breadcrumb generation
	 *
	 * @property routeMetadata
	 * @type Object
	 * @private
	 */
	routeMetadata = {
		app: {
			title: 'views.nav.menu.dashboard.label',
			icon: 'dashboard',
			linkable: true
		},
		'app.projects.index': {
			title: 'global.module.plural.project',
			icon: 'briefcase',
			linkable: true
		},
		'app.projects.create': {
			title: 'views.nav.menu.project.create',
			icon: 'plus',
			linkable: true,
			parent: 'app.projects.index'
		},
		'app.workspace': {
			title: null, // Dynamic from route
			icon: 'briefcase',
			linkable: true
		},
		'app.workspace.settings': {
			title: 'views.app.workspace.settings.title',
			icon: 'cogs',
			linkable: true,
			parent: 'app.workspace'
		},
		'app.workspace.settings.projects': {
			title: 'views.app.workspace.settings.title',
			icon: 'cogs',
			linkable: false,
			parent: 'app.workspace'
		},
		'app.workspace.settings.environment': {
			title: 'views.app.workspace.settings.title',
			icon: 'cogs',
			linkable: false,
			parent: 'app.workspace'
		},
		'app.workspace.settings.agents': {
			title: 'views.app.workspace.settings.title',
			icon: 'cogs',
			linkable: false,
			parent: 'app.workspace'
		},
		'app.workspace.runs': {
			title: 'views.app.workspace.runs.title',
			icon: 'exclamation-triangle',
			linkable: false,
			parent: 'app.workspace'
		},
		'app.workspace.settings.delete': {
			title: 'views.app.workspace.settings.title',
			icon: 'cogs',
			linkable: false,
			parent: 'app.workspace'
		},
		'app.project': {
			title: null, // Dynamic from route
			icon: 'briefcase',
			linkable: true,
			parent: 'app.projects.index'
		},
		'app.project.issue.index': {
			title: 'global.module.plural.issue',
			icon: 'tasks',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.issue.create': {
			title: 'views.nav.menu.issue.create',
			icon: 'plus',
			linkable: true,
			parent: 'app.project.issue.index'
		},
		'app.project.issue.page': {
			title: null, // Dynamic from route
			icon: 'tasks',
			linkable: true,
			parent: 'app.project.issue.index'
		},
		'app.project.issue.edit': {
			title: 'views.nav.menu.issue.edit',
			icon: 'pencil',
			linkable: true,
			parent: 'app.project.issue.page'
		},
		'app.project.idea.index': {
			title: 'views.nav.menu.idea.label',
			icon: 'lightbulb-o',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.idea.create': {
			title: 'views.nav.menu.idea.create',
			icon: 'plus',
			linkable: true,
			parent: 'app.project.idea.index'
		},
		'app.project.idea.page': {
			title: null, // Dynamic from route
			icon: 'lightbulb-o',
			linkable: true,
			parent: 'app.project.idea.index'
		},
		'app.project.wiki.index': {
			title: 'views.nav.menu.wiki.label',
			icon: 'book',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.wiki.create': {
			title: 'views.nav.menu.wiki.create',
			icon: 'plus',
			linkable: true,
			parent: 'app.project.wiki.index'
		},
		'app.project.wiki.page': {
			title: null, // Dynamic from route
			icon: 'book',
			linkable: true,
			parent: 'app.project.wiki.index'
		},
		'app.project.wiki.edit': {
			title: 'views.nav.menu.wiki.edit',
			icon: 'edit',
			linkable: true,
			parent: 'app.project.wiki.page'
		},
		'app.workspaces.index': {
			title: 'global.module.plural.workspace',
			icon: 'th-large',
			linkable: true,
			parent: 'app'
		},
		'app.workspaces.edit': {
			title: 'views.app.workspace.edit.header',
			icon: 'pencil',
			linkable: false,
			parent: 'app.workspaces.index'
		},
		'app.agent.index': {
			title: 'global.module.plural.agent',
			icon: 'android',
			linkable: true,
			parent: 'app'
		},
		'app.agent.create': {
			title: 'views.nav.menu.agent.create',
			icon: 'plus',
			linkable: true,
			parent: 'app.agent.index'
		},
		'app.agent.tools': {
			title: 'views.nav.menu.agent.tools',
			icon: 'wrench',
			linkable: true,
			parent: 'app.agent.index'
		},
		'app.agent.skills': {
			title: 'views.nav.menu.agent.skills',
			icon: 'book',
			linkable: true,
			parent: 'app.agent.index'
		},
		'app.agent.page': {
			title: null, // Dynamic from route
			icon: 'android',
			linkable: true,
			parent: 'app.agent.index'
		},
		'app.agent.edit': {
			title: 'global.form.edit',
			icon: 'edit',
			linkable: true,
			parent: 'app.agent.page'
		},
		'app.user.index': {
			title: 'global.module.plural.user',
			icon: 'user',
			linkable: true
		},
		'app.user.create': {
			title: 'views.nav.menu.user.create',
			icon: 'plus',
			linkable: true,
			parent: 'app.user.index'
		},
		'app.user.page': {
			title: null, // Dynamic from route
			icon: 'user',
			linkable: true,
			parent: 'app'
		},
		'app.project.board': {
			title: 'views.nav.menu.board.label',
			icon: 'columns',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.calendar': {
			title: 'views.nav.menu.calendar.label',
			icon: 'calendar',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.conversation': {
			title: 'views.nav.menu.conversation.label',
			icon: 'comments',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.conversation.index': {
			title: 'views.nav.menu.conversation.label',
			icon: 'comments',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.conversation.page': {
			title: null, // Dynamic from route
			icon: 'comments',
			linkable: true,
			parent: 'app.project.conversation.index'
		},
		'app.project.gantt': {
			title: 'views.nav.menu.gantt.label',
			icon: 'gantt',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.settings': {
			title: 'views.nav.menu.projectSettings.label',
			icon: 'cogs',
			linkable: true,
			parent: 'app.project'
		},
		'app.project.settings.ai': {
			title: 'views.app.project.settings.ai.navLabel',
			icon: 'bolt',
			linkable: false,
			parent: 'app.project.settings'
		},
		'app.settings': {
			title: 'views.nav.menu.settings.label',
			icon: 'cogs',
			linkable: true,
			parent: 'app'
		},
		'app.settings.users': {
			title: 'views.nav.menu.user.label',
			icon: 'users',
			linkable: true,
			parent: 'app.settings'
		},
		'app.settings.issue-types': {
			title: 'views.nav.menu.settings.issueTypes.label',
			icon: 'tags',
			linkable: true,
			parent: 'app.settings'
		},
		'app.settings.issue-statuses': {
			title: 'views.nav.menu.settings.issueStatuses.label',
			icon: 'flag',
			linkable: true,
			parent: 'app.settings'
		},
		'app.settings.email': {
			title: 'views.nav.menu.settings.email.label',
			icon: 'envelope',
			linkable: true,
			parent: 'app.settings'
		},
		'app.settings.limits': {
			title: 'views.nav.menu.settings.limits.label',
			icon: 'sliders',
			linkable: true,
			parent: 'app.settings'
		},
		'app.settings.services': {
			title: 'views.nav.menu.settings.services.label',
			icon: 'plug',
			linkable: true,
			parent: 'app.settings'
		},
		'app.workflow.index': {
			title: 'views.nav.menu.workflow.label',
			icon: 'sitemap',
			linkable: true,
			parent: 'app'
		},
		'app.workflow.create': {
			title: 'views.nav.menu.workflow.create',
			icon: 'sitemap',
			linkable: true,
			parent: 'app.workflow.index'
		},
		'app.workflow.page': {
			title: null, // Dynamic from route
			icon: 'sitemap',
			linkable: true,
			parent: 'app.workflow.index'
		},
		'app.workflow.runs': {
			title: 'views.app.workflow.runsList.title',
			icon: 'sitemap',
			linkable: true,
			parent: 'app.workflow.page'
		},
		'app.workflow.run': {
			title: null, // Dynamic from route
			icon: 'sitemap',
			linkable: false,
			parent: 'app.workflow.runs'
		},
		'app.role.index': {
			title: 'global.module.plural.role',
			icon: 'key',
			linkable: true,
			parent: 'app'
		},
		'app.role.page': {
			title: null, // Dynamic from route
			icon: 'key',
			linkable: true,
			parent: 'app.role.index'
		},
	};

	/**
	 * This function returns the breadcrumb for a given route.
	 *
	 * @param {String} route - The route to get the breadcrumb for
	 * @returns {Object} The breadcrumb object
	 */
	getBreadcrumb(route) {
		return this.routeMetadata[route];
	}

	/**
	 * Get route parameters for a given route
	 * For nested routes, includes parent route params
	 *
	 * @method getRouteParams
	 * @param {String} routeName - Route name
	 * @returns {Array} Array of route params
	 * @public
	 */
	getRouteParams(routeName) {
		const currentRoute = this.router.currentRoute;
		const params = [];

		if (currentRoute) {
			const routeInfo = currentRoute;

			// Workspace routes carry the workspace short code
			if (routeName.startsWith('app.workspace') && !routeName.startsWith('app.workspaces')) {
				let info = routeInfo;
				while (info && info.params?.shortcode === undefined) {
					info = info.parent;
				}
				if (info) {
					params.push(info.params.shortcode);
				}
			}

			// Handle project routes - always include shortcode for project-related routes
			if (
				routeName.includes('project') &&
				!routeName.includes('projects')
			) {
				if (this.trackedProject.shortCode) {
					params.push(this.trackedProject.shortCode);
				}
			}

			// Handle nested issue routes - need both shortcode (parent) and issue_number
			if (
				routeName.includes('issue.page') ||
				routeName.includes('issue.edit')
			) {
				// shortcode is already added above if it's a project route
				const issueNumber = routeInfo.params?.issue_number;
				if (issueNumber) {
					params.push(issueNumber);
				}
			}

			// Handle nested wiki routes - need both shortcode (parent) and wiki_name
			if (
				routeName.includes('wiki.page') ||
				routeName.includes('wiki.edit')
			) {
				// shortcode is already added above if it's a project route
				const wikiName = routeInfo.params?.wiki_name;
				if (wikiName) {
					params.push(wikiName);
				}
			}

			// Handle user routes - single param
			if (
				routeName.includes('user.page') ||
				routeName.includes('user.edit')
			) {
				const userId = routeInfo.params?.user_id;
				if (userId) {
					params.push(userId);
				}
			}
		}

		return params;
	}

	/**
	 * Create a breadcrumb item object
	 *
	 * @method createBreadcrumbItem
	 * @param {String} routeName - Route name
	 * @param {Object} config - Breadcrumb configuration
	 * @returns {Object|null} Breadcrumb item or null if should be skipped
	 * @public
	 */
	createBreadcrumbItem(routeName, config) {
		if (!config.title) {
			return null;
		}
		const routeParams = this.getRouteParams(routeName);
		
		let title = config.title;
		if (title && title.includes('.')) {
			try {
				title = this.intl.t(title);
			} catch (e) {
				console.error(`Error translating title for route ${routeName}: ${e}`);
			}
		}
		return {
			title,
			route: routeName,
			params: routeParams,
			icon: config.icon,
			linkable: config.linkable !== false,
			record: config.record || false
		};
	}

	/**
	 * Set the title for a given route
	 *
	 * @method setTitle
	 * @param {String} route - Route name
	 * @param {String} title - Title
	 * @public
	 */
	setTitle(route, title) {
		this.routeMetadata[route].title = title;
		this._dynamicTitles = { ...this._dynamicTitles, [route]: title };
	}

	/**
	 * Set the parent route of a given route, for pages whose trail depends on context
	 *
	 * @method setParent
	 * @param {String} route - Route name
	 * @param {String} parent - Parent route name
	 * @public
	 */
	setParent(route, parent) {
		this.routeMetadata[route].parent = parent;
	}

	/**
	 * Set the icon for a given route
	 *
	 * @method setIcon
	 * @param {String} route - Route name
	 * @param {String} icon - Icon name
	 * @public
	 */
	setIcon(route, icon) {		
		this.routeMetadata[route].icon = icon;
	}

	/**
	 * Returns true when the current route lives under the project context
	 * (i.e. the URL carries a project shortcode such as app.project.issue.index).
	 * Routes like app.user.*, app.role.*, app.projects.* and app itself are
	 * NOT project-related and return false.
	 *
	 * @property isProjectRelatedRoute
	 * @type Boolean
	 * @public
	 */
	get isProjectRelatedRoute() {
		const routeName = this.router.currentRouteName;
		return routeName === 'app.project' || routeName?.startsWith('app.project.');
	}

	/**
	 * Returns the human-readable label for the currently active route.
	 * Reactive to route changes (reads router.currentRouteName) and to dynamic
	 * title updates from record-detail routes (reads _dynamicTitles).
	 *
	 * @property currentPageLabel
	 * @type String|null
	 * @public
	 */
	get currentPageLabel() {
		const routeName = this.router.currentRouteName;
		const config = this.routeMetadata[routeName];

		if (!config) {
			return null;
		}

		const dynamicTitle = this._dynamicTitles[routeName];
		if (dynamicTitle) {
			return dynamicTitle;
		}

		const key = config.title;
		if (!key) {
			return null;
		}

		if (key.includes('.')) {
			try {
				return this.intl.t(key);
			} catch (e) {
				return key;
			}
		}

		return key;
	}
}
