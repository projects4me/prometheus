/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { effectiveActionValue } from 'prometheus/utils/acl/effective-permission';

/**
 * This component is used to render dropdown containing the list of available options
 * that the permission have.
 *
 * @class RolePermissionOptionsComponent
 * @namespace Prometheus.Components
 * @extends Ember.Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class RolePermissionOptionsComponent extends Component {

    /**
     * The option matching the permission's effective value: the stored value, or for a
     * permission without a row what `@resolutionMode` resolves it to.
     *
     * @property selectedOption
     * @type {{label: string, value: string}|undefined}
     */
    get selectedOption() {
        let value = effectiveActionValue(this.args.value, this.args.resolutionMode);
        return (this.args.options || []).find((option) => String(option.value) === value);
    }

    /**
     * Update the access level of the permission from the chosen option.
     *
     * @param {Prometheus.Models.Permission} permission
     * @param {String} flag
     * @param {{value: String}} option
     * @method updateAccessLevel
     */
    @action updateAccessLevel(permission, flag, option) {
        if (!option) {
            return;
        }
        permission[flag] = option.value;
    }

    /**
     * Update the permission, then refresh the save button's disabled state.
     *
     * @param {Prometheus.Models.Permission} permission
     * @param {String} flag
     * @param {Function} updateDisableState
     * @param {{value: String}} option
     * @method updatePermission
     */
    @action updatePermission(permission, flag, updateDisableState, option) {
        this.updateAccessLevel(permission, flag, option);
        if (typeof updateDisableState === 'function') {
            updateDisableState(permission);
        }
    }
}
