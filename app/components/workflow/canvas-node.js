/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { htmlSafe } from '@ember/template';
import { service } from '@ember/service';
import { CATEGORY_ICONS, isErrorPort, isOptionalPort, portLabelKey } from 'prometheus/utils/workflow/node-catalog';
import { HEADER_HEIGHT, NODE_WIDTH, PORT_HEIGHT, nodeHeight } from 'prometheus/utils/workflow/node-geometry';

/**
 * One node on the workflow canvas: its header, its input port and its output ports. It only presents; the
 * canvas handles the pointer.
 *
 * @class WorkflowCanvasNodeComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class WorkflowCanvasNodeComponent extends Component {
    @service intl;

    /**
     * The output ports to draw: the name or label shown, and whether the port is an error port, the undo port,
     * the first of the error ports (after the divider) or one the user added that has no edge yet
     *
     * @property portViews
     * @type Array
     * @public
     */
    get portViews() {
        let { node, graph } = this.args;
        let seenError = false;
        return node.ports.map(port => {
            let key = portLabelKey(port);
            let error = isErrorPort(port);
            let view = {
                port,
                label: key ? this.intl.t(key) : port,
                error,
                undo: port === 'compensate',
                first: error && !seenError,
                unsaved: isOptionalPort(port) && !graph?.edgeFrom(node, port)
            };
            seenError = seenError || error;
            return view;
        });
    }

    /**
     * The position and size of the node, all numbers
     *
     * @property style
     * @type SafeString
     * @public
     */
    get style() {
        let node = this.args.node;
        return htmlSafe(`left: ${Number(node.x)}px; top: ${Number(node.y)}px; width: ${NODE_WIDTH}px; `
            + `height: ${nodeHeight(node.ports.length)}px;`);
    }

    /**
     * @property headerStyle
     * @type SafeString
     * @public
     */
    get headerStyle() {
        return htmlSafe(`height: ${HEADER_HEIGHT}px;`);
    }

    /**
     * @property portStyle
     * @type SafeString
     * @public
     */
    get portStyle() {
        return htmlSafe(`height: ${PORT_HEIGHT}px; line-height: ${PORT_HEIGHT}px;`);
    }

    /**
     * The step of the run shown over the flow that ran this node, if any
     *
     * @property step
     * @type Object
     * @public
     */
    get step() {
        return this.args.trace?.stepOf(this.args.node);
    }

    /**
     * @property icon
     * @type String
     * @public
     */
    get icon() {
        return CATEGORY_ICONS[this.args.node.category];
    }
}
