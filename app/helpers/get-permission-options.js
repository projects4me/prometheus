/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Helper from '@ember/component/helper';
import { service } from '@ember/service';
import { permissionOptionValues } from 'prometheus/utils/acl/permission-options';

/**
 * Returns permission select options for a module-action resource.
 *
 * Uses `scopedApiOptions` (all/members/none → 1/2/0) for resources listed in
 * `aclSettings.scopedResources` (e.g. project.get); otherwise `apiOptions`
 * (allow/none → 1/0).
 *
 * Pass the resource name so the list recomputes when the resource changes.
 *
 * @class GetPermissionOptions
 * @extends Ember.Component.Helper
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class GetPermissionOptionsHelper extends Helper {

    /**
     * @property settings
     * @type Ember.Service
     * @private
     */
    @service settings;

    /**
     * @property intl
     * @type Ember.Service
     * @private
     */
    @service intl;

    /**
     * @param {string} resourceOrType resourceName (e.g. project.get) or legacy options key
     * @returns {Object[]}
     */
    compute([resourceOrType]) {
        let options = permissionOptionValues(resourceOrType, this.settings.get('aclSettings'));

        return Object.entries(options).map(([key, value]) => ({
            label: this.intl.t(`views.app.role.tabs.permission.options.${key}`),
            value: value
        }));
    }
}
