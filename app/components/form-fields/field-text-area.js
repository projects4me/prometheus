import FormFieldsComponent from "./form-fields";

/**
 * Multi-line text field. It grows with its content up to a maximum height, then scrolls.
 *
 * @class FieldTextArea
 * @namespace Prometheus.Components
 * @extends FormField
 */
export default class FormFieldsFieldTextAreaComponent extends FormFieldsComponent {

    /**
     * The text of the reserved message line, shown once the field was left
     *
     * @property messageText
     * @type String
     * @for FieldTextArea
     */
    get messageText() {
        return this.isInvalid ? this.args.message : '';
    }

    /**
     * True when the caller turned growing off with `@grow={{false}}`
     *
     * @property isGrowOff
     * @type Boolean
     * @for FieldTextArea
     */
    get isGrowOff() {
        return this.args.grow === false;
    }
}
