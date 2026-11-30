/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from "@glimmer/component";
import { action } from "@ember/object";
import { tracked } from "@glimmer/tracking";
/**
 * This component is used to render the button element.
 *
 * @class AppUiButtonComponent
 * @namespace Prometheus.Components
 * @extends Ember.Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AppUiButtonComponent extends Component {
    /**
     * This property is used to track the disabled state of the button.
     *
     * @property disabled
     * @type Boolean
     * @for AppUiButtonComponent
     */
    @tracked disabled = false;

    /**
     * True while the async onClick action runs; shown as a spinner and aria-busy.
     *
     * @property busy
     * @type Boolean
     * @for AppUiButtonComponent
     */
    @tracked busy = false;

    /**
     * The class list: the root class plus the modifiers for @variant, @size, @iconOnly, @block and busy. Without
     * @variant or @size no modifier is added, so buttons that still carry legacy btn classes look as before.
     *
     * @property classes
     * @type String
     * @for AppUiButtonComponent
     */
    get classes() {
        const args = this.args;
        const list = ['app-ui-button'];
        if (args.variant) list.push(`app-ui-button--${args.variant}`);
        if (args.size) list.push(`app-ui-button--${args.size}`);
        if (args.iconOnly) list.push('app-ui-button--icon-only');
        if (args.fullWidth) list.push('app-ui-button--block');
        if (this.busy) list.push('is-busy');
        return list.join(' ');
    }

    /**
     * This property returns the disabled state of the button.
     *
     * @property handleDisabled
     * @type Boolean
     * @for AppUiButtonComponent
     */
    get handleDisabled() {
        if(this.args.disableOnEmpty){
            let content = this.args.content;
            if(_.isEmpty(content)){
                return true;
            }
        }
        return this.disabled;
    }

    /**
     * This function is triggered when user clicks on the button. It calls the action passed to
     * onClick argument. It also disables the button when the action is in progress and enables it
     * when the action is completed. If user don't want to enable the button after the action is
     * completed, they can set disableOnSuccess to true.
     *
     * @method handleClick
     * @param {Event} e The event object.
     * @for AppUiButtonComponent
     * @public
     */
    @action async handleClick(e) {
        let onClick = this.args.onClick;
        if (this.disabled || this.busy) {
            return;
        }
        if (typeof onClick !== 'function') {
            console.error('must pass function to button component');
            return;
        }
        this.disabled = true;
        this.busy = true;
        try {

            await (this.args.eventRequired ? onClick(e) : onClick());

            if (!this.args.disableOnSuccess) {
                this.disabled = false;
            }
        } catch (err) {
            this.disabled = false;
            console.error(err);
        } finally {
            if (!this.isDestroying && !this.isDestroyed) {
                this.busy = false;
            }
        }
    }
}
