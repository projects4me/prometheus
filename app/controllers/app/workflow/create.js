/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';
import PageController, { WORKFLOW_PARAMS } from './page';

/**
 * The editor of a new workflow; once saved, the editor moves to the workflow's page
 *
 * @class AppWorkflowCreateController
 * @namespace Prometheus.Controllers
 * @extends AppWorkflowPageController
 */
export default class AppWorkflowCreateController extends PageController {
    /**
     * @property queryParams
     * @type Array
     * @public
     */
    queryParams = [...Object.keys(WORKFLOW_PARAMS), 'workspace', 'kind', 'connection'];

    /**
     * The `workspace` query param: the workspace the new workflow belongs to
     *
     * @property workspace
     * @type String
     * @public
     */
    @tracked workspace = null;

    /**
     * The `kind` query param: `integration_flow` presets the new workflow's kind
     *
     * @property kind
     * @type String
     * @public
     */
    @tracked kind = null;

    /**
     * The `connection` query param: the name of the connection an integration flow starts from
     *
     * @property connection
     * @type String
     * @public
     */
    @tracked connection = null;

    /**
     * @method afterSave
     * @param {Prometheus.Models.Workflow} workflow
     * @param {Number} problems the steps and connections that could not be saved; the editor stays open so
     * the marked ones can be fixed
     * @protected
     */
    afterSave(workflow, problems) {
        if (!problems) {
            this.router.transitionTo('app.workflow.page', workflow.id);
        }
    }
}
