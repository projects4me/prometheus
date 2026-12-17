/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { tracked } from '@glimmer/tracking';

/**
 * Default Yup error types mapped to the shared `errors.*` translations.
 *
 * @property DEFAULT_ERROR_TYPES
 * @type String[]
 * @private
 */
const DEFAULT_ERROR_TYPES = ['required', 'optionality'];

/**
 * Translates a Yup validation error into its display string.
 *
 * @method formatValidationError
 * @param {Object} error
 * @param {Object} intl
 * @return {String}
 */
export function formatValidationError(error, intl) {
    if (DEFAULT_ERROR_TYPES.includes(error?.type)) {
        return intl.t(`errors.${error.type}`);
    }
    return error?.errors?.[0] ?? error?.message ?? '';
}

/**
 * Stateful Yup validator for a single form section: tracks touched fields, guards against out-of-order
 * async validation results with per-field monotonic sequence counters, and exposes tracked validation
 * messages keyed as `{ [sectionName]: { [fieldName]: text } }` for `FormFields::*`.
 *
 * @class YupFormValidator
 * @namespace Prometheus.Utils.Yup
 */
export default class YupFormValidator {
    /**
     * Per-field validation messages keyed by section name and field name.
     *
     * @property message
     * @type Object
     * @public
     */
    @tracked message = {};

    /**
     * Name of the metadata section this validator validates.
     *
     * @property sectionName
     * @type String
     * @private
     */
    sectionName = '';

    /**
     * Yup object schema for the section.
     *
     * @property schema
     * @type Object
     * @private
     */
    schema = null;

    /**
     * Ember intl service for translating default Yup errors.
     *
     * @property intl
     * @type Object
     * @private
     */
    intl = null;

    /**
     * Fields that have been validated at least once so subsequent edits re-validate live.
     *
     * @property touchedFields
     * @type Set<String>
     * @private
     */
    touchedFields = new Set();

    /**
     * Monotonic sequence counters per field so stale async validations never overwrite newer results.
     *
     * @property validationSeq
     * @type Object
     * @private
     */
    validationSeq = {};

    /**
     * @param {String} sectionName
     * @param {Object} schema Yup object schema
     * @param {Object} intl Ember intl service
     */
    constructor(sectionName, schema, intl) {
        this.sectionName = sectionName;
        this.schema = schema;
        this.intl = intl;
    }

    /**
     * Whether a field has been blurred/validated at least once.
     *
     * @method isTouched
     * @param {String} fieldName
     * @return {Boolean}
     * @public
     */
    isTouched(fieldName) {
        return this.touchedFields.has(fieldName);
    }

    /**
     * Validates a single field against the schema and updates its message unless superseded or torn down.
     *
     * @method validateField
     * @param {String} fieldName
     * @param {Object} model
     * @param {Function} [isGone] returns true once the owning component is destroying/destroyed
     * @return {Promise<void>}
     * @public
     */
    async validateField(fieldName, model, isGone) {
        if (!this.schema?.fields?.[fieldName]) {
            return;
        }
        this.touchedFields.add(fieldName);
        let seq = (this.validationSeq[fieldName] ?? 0) + 1;
        this.validationSeq[fieldName] = seq;
        try {
            await this.schema.validateAt(fieldName, model);
            if (isGone?.() || this.validationSeq[fieldName] !== seq) {
                return;
            }
            this.setFieldMessage(fieldName, '');
        } catch (error) {
            if (isGone?.() || this.validationSeq[fieldName] !== seq) {
                return;
            }
            this.setFieldMessage(fieldName, formatValidationError(error, this.intl));
        }
    }

    /**
     * Validates all fields in the schema and updates `this.message` without overwriting newer per-field results.
     *
     * @method validateAll
     * @param {Object} model
     * @param {Function} [isGone] returns true once the owning component is destroying/destroyed
     * @return {Promise<String|null>} the first invalid field name, or null when valid
     * @public
     */
    async validateAll(model, isGone) {
        let fieldNames = Object.keys(this.schema?.fields ?? {});
        let seqs = {};
        for (let fieldName of fieldNames) {
            let seq = (this.validationSeq[fieldName] ?? 0) + 1;
            this.validationSeq[fieldName] = seq;
            seqs[fieldName] = seq;
        }

        let validationMessages = {};
        let firstInvalid = null;
        try {
            await this.schema.validate(model, { abortEarly: false });
        } catch (error) {
            let inner = Array.isArray(error?.inner) && error.inner.length ? error.inner : [error];
            for (let entry of inner) {
                let fieldName = entry?.path;
                if (fieldName && !validationMessages[fieldName]) {
                    validationMessages[fieldName] = formatValidationError(entry, this.intl);
                    firstInvalid ??= fieldName;
                }
            }
        }

        if (isGone?.()) {
            return firstInvalid;
        }

        let nextSection = { ...(this.message[this.sectionName] ?? {}) };
        for (let fieldName of fieldNames) {
            if (this.validationSeq[fieldName] === seqs[fieldName]) {
                nextSection[fieldName] = validationMessages[fieldName] ?? '';
            }
        }

        this.message = {
            ...this.message,
            [this.sectionName]: nextSection
        };
        return firstInvalid;
    }

    /**
     * Updates a single field's validation message immutably so Glimmer tracking updates.
     *
     * @method setFieldMessage
     * @param {String} fieldName
     * @param {String} text
     * @private
     */
    setFieldMessage(fieldName, text) {
        this.message = {
            ...this.message,
            [this.sectionName]: {
                ...(this.message[this.sectionName] ?? {}),
                [fieldName]: text
            }
        };
    }
}
