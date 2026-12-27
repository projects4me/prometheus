/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from '@ember/service';
import App from 'prometheus/routes/app';
import { objectAt } from 'prometheus/utils/array/object-at';
import { setWorkspaceBreadcrumb } from 'prometheus/utils/workspace/breadcrumb';
import { findConnector } from 'prometheus/utils/workspace/integrations';

/**
 * The connection page of a workspace: loads the workspace, the connection, its connector from the catalog and its
 * service user and owner. A connection of another workspace is a 404.
 *
 * @class Connection
 * @namespace Prometheus.Routes.Workspace
 * @module App.Workspace
 * @extends App
 */
export default class WorkspaceConnectionRoute extends App {
    @service trackedProject;

    /**
     * @method model
     * @param {Object} params `{ connection_id }`
     * @return {Object} `{ workspace, connection, connector, serviceUser, owner }`, or `{ notFound: true }` or `{ failed: true }`
     * @protected
     */
    async model(params) {
        let shortCode = this.paramsFor('app.workspace').shortcode;
        try {
            let workspaces = await this.store.query('workspace', {
                query: `((Workspace.shortCode : ${shortCode}))`,
                rels: 'manager',
                limit: 1
            });
            let workspace = objectAt(workspaces, 0);
            if (!workspace) {
                return { notFound: true };
            }
            let connection;
            try {
                connection = await this.store.findRecord('integrationconnection', params.connection_id, { reload: true });
            } catch (error) {
                if (String(error?.errors?.[0]?.status ?? error?.statusCode) === '404') {
                    return { notFound: true };
                }
                throw error;
            }
            if (String(this.relatedId(connection, 'workspaceId', 'workspace')) !== String(workspace.id)) {
                return { notFound: true };
            }
            setWorkspaceBreadcrumb(this.breadcrumb, this.trackedProject, workspace);
            let [connectors, serviceUser, owner] = await Promise.all([
                this.store.findAll('integrationconnector', { reload: true }).then((list) => list.slice(), () => []),
                this.findUser(this.relatedId(connection, 'serviceUserId', 'serviceUser')),
                this.findUser(this.relatedId(connection, 'ownerId', 'owner'))
            ]);
            return { workspace, connection, connector: findConnector(connectors, connection), serviceUser, owner };
        } catch (error) {
            this.errorManager.handleLoadError(error, { moduleName: 'workspace' });
            return { failed: true };
        }
    }

    /**
     * The id a connection holds for a related record: its id attribute, else the id of the relationship
     *
     * @method relatedId
     * @param {Integrationconnection} connection
     * @param {String} attribute
     * @param {String} relationship
     * @return {String|null}
     */
    relatedId(connection, attribute, relationship) {
        return connection[attribute] ?? connection.belongsTo(relationship).id();
    }

    /**
     * A user by id; null when there is none or the user can't be read
     *
     * @method findUser
     * @param {String} id
     * @return {Promise<User|null>}
     */
    async findUser(id) {
        if (!id) {
            return null;
        }
        try {
            return await this.store.findRecord('user', id);
        } catch {
            return null;
        }
    }

    /**
     * @method setupController
     * @param {Prometheus.Controllers.App} controller
     * @param {Object} model
     * @protected
     */
    setupController(controller, model) {
        super.setupController(controller, model);
        controller.set('model', model);
    }

    /**
     * @method resetController
     * @param {Prometheus.Controllers.App} controller
     * @protected
     */
    resetController(controller) {
        super.resetController?.(...arguments);
        controller.reset();
    }
}
