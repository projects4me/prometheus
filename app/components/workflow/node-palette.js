/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { CATEGORIES, CATEGORY_ICONS, NODE_DRAG_TYPE, INTEGRATION_FLOW, INTEGRATION_KINDS, isIntegrationKind, kindsOf, kindLabelKey } from 'prometheus/utils/workflow/node-catalog';

/**
 * The node palette of the workflow editor: the kinds of each category, to drag onto the canvas or click to
 * add under the other nodes.
 *
 * An integration flow also gets an Integrations group with the kinds only it can use.
 *
 * @argument {String} workflowKind `business` or `integration_flow`
 *
 * @class WorkflowNodePaletteComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class WorkflowNodePaletteComponent extends Component {
    /**
     * The categories with their icon and kinds
     *
     * @property groups
     * @type Array
     * @public
     */
    get groups() {
        let groups = CATEGORIES.map(category => ({
            category,
            icon: CATEGORY_ICONS[category],
            kinds: kindsOf(category).filter(kind => !isIntegrationKind(category, kind)).map(kind => this.item(kind))
        }));
        if (this.args.workflowKind === INTEGRATION_FLOW) {
            groups.push({
                group: 'integrations',
                icon: 'plug',
                kinds: Object.entries(INTEGRATION_KINDS).flatMap(([category, kinds]) => kinds.map(kind => this.item(kind, category)))
            });
        }
        return groups;
    }

    /**
     * @method item
     * @param {String} kind
     * @param {String} category the item's own category, when the group is not its category
     * @return {Object}
     * @private
     */
    item(kind, category) {
        return { kind, category, labelKey: kindLabelKey(kind) };
    }

    /**
     * Hands the dragged kind to the canvas
     *
     * @method startDrag
     * @param {String} category
     * @param {String} kind
     * @param {DragEvent} event
     * @public
     */
    @action startDrag(category, kind, event) {
        if (this.args.disabled) {
            event.preventDefault();
            return;
        }
        event.dataTransfer.setData(NODE_DRAG_TYPE, JSON.stringify({ category, kind }));
        event.dataTransfer.effectAllowed = 'copy';
    }

    /**
     * @method add
     * @param {String} category
     * @param {String} kind
     * @param {Event} event
     * @public
     */
    @action add(category, kind, event) {
        event?.preventDefault();
        if (!this.args.disabled) {
            this.args.onAdd?.(category, kind);
        }
    }
}
