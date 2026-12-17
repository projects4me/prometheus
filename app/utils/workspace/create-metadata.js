/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import generateSchemaFromMeta from 'prometheus/utils/yup/generate-schema';

/**
 * Validation metadata for the `workspaceCreate` form section, shared by `Workspace::CreateDialog` and
 * `AppWorkspacesCreateController` (and `WorkspaceSettingsDeleteController`, which extends it).
 *
 * @method workspaceCreateSection
 * @return {Object} the metadata section
 */
export function workspaceCreateSection() {
    return {
        name: 'workspaceCreate',
        fields: [
            {
                name: 'name',
                validations: {
                    default: {
                        type: 'string',
                        rules: [{ name: 'trim' }, { name: 'required' }]
                    }
                }
            },
            {
                name: 'shortCode',
                validations: {
                    default: {
                        type: 'string',
                        rules: [{ name: 'trim' }, { name: 'required' }]
                    }
                }
            }
        ]
    };
}

/**
 * Full metadata wrapper containing the `workspaceCreate` section for `generateSchemaFromMeta` and
 * `PrometheusCreateController`.
 *
 * @method workspaceCreateMetadata
 * @return {Object}
 */
export function workspaceCreateMetadata() {
    return {
        sections: [workspaceCreateSection()]
    };
}

/**
 * Builds the Yup schema for `workspaceCreate`.
 *
 * @method buildWorkspaceCreateSchema
 * @return {Object} Yup object schema
 */
export function buildWorkspaceCreateSchema() {
    return generateSchemaFromMeta(workspaceCreateMetadata()).workspaceCreate;
}
