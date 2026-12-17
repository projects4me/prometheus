/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

/**
 * Shared workspace details fields (Name, Short code, Description, Manager) rendered by both
 * `Workspace::DetailsForm` and `Workspace::CreateDialog`. Owns its field DOM contract for native
 * dialog autofocus and focusing a named invalid field.
 *
 * @class WorkspaceDetailsFieldsComponent
 * @namespace Prometheus.Components.Workspace
 * @extends Component
 */
export default class WorkspaceDetailsFieldsComponent extends Component {
    /**
     * Marks the Name input with the native `autofocus` attribute when rendered inside a `<dialog>` so
     * `dialog.showModal()` focuses Name directly instead of the modal close button.
     *
     * @method setupNameAutofocus
     * @param {HTMLElement} element
     * @public
     */
    setupNameAutofocus = (element) => {
        if (this.args.dialogAutofocus) {
            element.setAttribute('autofocus', '');
        }
    };

    /**
     * Registers a field-focus callback with the caller so validation can focus any invalid field without
     * callers reaching into this component's DOM structure.
     *
     * @method setupRoot
     * @param {HTMLElement} element
     * @return {Function} teardown callback
     * @public
     */
    setupRoot = (element) => {
        this.args.onRegisterFocus?.((fieldName) => this.focusField(element, fieldName));
        return () => {
            this.args.onRegisterFocus?.(null);
        };
    };

    /**
     * Moves focus to the control of the named field inside this component.
     *
     * @method focusField
     * @param {HTMLElement} root
     * @param {String} fieldName
     * @private
     */
    focusField(root, fieldName) {
        let control = root.querySelector(
            `[data-field="workspace.${fieldName}"] input, [data-field="workspace.${fieldName}"] textarea`
        );
        control?.focus();
    }
}
