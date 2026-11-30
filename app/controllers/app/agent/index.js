/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { action } from '@ember/object';
import { tracked } from '@glimmer/tracking';
import PrometheusListController from 'prometheus/controllers/prometheus/list';

/**
 * The controller of the agents list.
 *
 * @class AppAgentIndexController
 * @namespace Prometheus.Controllers
 * @module App.Agent
 * @extends PrometheusListController
 */
export default class AppAgentIndexController extends PrometheusListController {
    /**
     * The search schema <EzSearch> filters the list with.
     *
     * @property querySchema
     * @type Object
     */
    @tracked querySchema = null;

    /**
     * What differs on this list when saving a search.
     *
     * @method savedSearchContext
     * @return {Object}
     */
    savedSearchContext() {
        return { relatedTo: 'agent', messagePrefix: 'views.app.agent.list.savedsearch' };
    }

    sort = 'Agent.name';
    order = 'asc';

    /**
     * The columns of the list's `<AppUi::DataTable>`; the template's cell block draws them.
     *
     * @property columns
     * @type Array
     */
    get columns() {
        return [
            { key: 'agent', label: this.intl.t('views.app.agent.list.agent'), sortable: true, sortKey: 'Agent.name', class: 'agents-list__agent', role: 'main' },
            { key: 'sponsor', label: this.intl.t('views.app.agent.list.sponsor'), sortable: true, sortKey: 'sponsor.name' },
            { key: 'models', label: this.intl.t('views.app.agent.list.models'), sortable: true, sortKey: 'Agent.modelConfig' },
            { key: 'projects', label: this.intl.t('views.app.agent.list.projects'), class: 'agents-list__projects' },
            { key: 'grants', label: this.intl.t('views.app.agent.list.grants') },
            { key: 'last-active', label: this.intl.t('views.app.agent.list.lastActive'), sortable: true, sortKey: 'user.lastActivityAt', role: 'lo' }
        ];
    }

    /**
     * The project memberships of the agents on the page.
     *
     * @property memberships
     * @type Array
     */
    memberships = [];

    /**
     * The project names of an agent, from its user's memberships.
     *
     * @method projectsOf
     * @param {Prometheus.Models.Agent} agent
     * @return {Array}
     */
    projectsOf = (agent) => {
        return (this.memberships || [])
            .filter((membership) => String(membership.userId) === String(agent.userId))
            .map((membership) => membership.project)
            .filter(Boolean);
    };

    /**
     * An agent's status lives on its user: sets the user's account status.
     *
     * @method activationTarget
     * @param {Prometheus.Models.Agent} agent
     * @param {Boolean} active
     * @return {Prometheus.Models.User|null}
     * @protected
     */
    activationTarget(agent, active) {
        let status = active ? 'active' : 'inactive';
        if (!agent.user || agent.user.accountStatus === status) {
            return null;
        }
        agent.user.set('accountStatus', status);
        return agent.user;
    }

    /**
     * Activates or deactivates one agent from its row menu, saving the user the status lives on. A failed save is
     * rolled back and reported.
     *
     * @method setActive
     * @param {Prometheus.Models.Agent} agent
     * @param {Boolean} active
     * @return {Promise}
     * @public
     */
    @action
    async setActive(agent, active) {
        let target = this.activationTarget(agent, active);
        if (!target) {
            return;
        }
        try {
            await target.save();
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.toasts.show({ text: this.intl.t('views.app.module.list.activation.updated', { moduleName: this.intl.t('global.module.plural.agent'), updated: 1, failed: 0, htmlSafe: true }), kind: 'success', duration: 3000 });
        } catch {
            target.rollbackAttributes();
            if (this.isDestroying || this.isDestroyed) {
                return;
            }
            this.toasts.show({ text: this.intl.t('views.app.module.list.activation.partial', { moduleName: this.intl.t('global.module.plural.agent'), updated: 0, failed: 1, htmlSafe: true }), kind: 'error', duration: 6000 });
        }
    }
}
