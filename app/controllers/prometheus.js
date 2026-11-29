/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Controller from '@ember/controller';
import { service } from '@ember/service';
import { action } from '@ember/object';
import ENV from 'prometheus/config/environment';
import _ from 'lodash';
import generateSchemaFromMeta from 'prometheus/utils/yup/generate-schema';

/**
 * This is the core application controller that contains the basic login
 * that we want to support
 *
 * @class Prometheus
 * @namespace Prometheus.Controllers
 * @extends Ember.Controller
 * @author Hammad Hassan gollmer@gmail.com
 */
export default class PrometheusController extends Controller {
	/**
	 * The session service (services/session.js)
	 *
	 * @property session
	 * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
	 * @public
	 */
	@service('session') session;

	/**
	 * The service that we use to maintain the currentUser
	 *
	 * @property currentUser
	 * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
	 * @public
	 */
	@service('current-user') currentUser;

	/**
	 * The intl library service that is used in order to get the translations
	 *
	 * @property intl
	 * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
	 * @public
	 */
	@service('intl') intl;

	/**
	 * The store service that is used to interact ember data APIs.
	 *
	 * @property store
	 * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
	 * @public
	 */
	@service('store') store;

	/**
	 * The router service provides access to route
	 *
	 * @property router
	 * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
	 * @public
	 */
	@service('router') router;

    /**
     * This service is used to different types of errors.
     * 
     * @property errorManager
     * @type Ember.Service
     * @for App
     * @protected
     */
	@service('errorManager') errorManager;

	/**
	 * The toasts service shows the feedback toasts
	 *
	 * @property toasts
	 * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
	 * @private
	 */
	@service toasts;

	/**
	 * The confirm-prompt service asks two-choice questions in a modal
	 *
	 * @property confirmPrompt
	 * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
	 * @private
	 */
	@service confirmPrompt;

    /**
     * The trackedProject service provides the selected project.
     *
     * @property trackedProject
     * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
     * @private
     */
    @service trackedProject;	

	/**
	 * The settings service maintains all of the system level configurations.
	 *
	 * @property settings
	 * @type Ember.Service
	 * @for Prometheus.Controllers.Prometheus
	 * @public
	 */
	@service settings;

	/**
	 * API's host.
	 *
	 * @property apiHost
	 * @type String
	 * @for Prometheus.Controllers.Prometheus
	 */
	apiHost = ENV.api.host;

	/**
	 * This action helps us set a related fields
	 *
	 * @param {Prometheus.Models} model
	 * @param {String} field
	 * @param {Object} target
	 * @public
	 */
	@action selectRelated(model, field, target) {
		model.set(field, target.value);
	}

	/**
	 * This action helps us set a related fields
	 *
	 * @param {Object} obj
	 * @param {String} field
	 * @param {Object} target
	 * @public
	 */
	@action selectStatic(obj, field, target) {
		obj.set(field, target);
	}

	/**
	 * Persists a single attribute change on a model. This is primarily used by
	 * inline-editable UIs so page controllers do not need bespoke save actions
	 * for each model/field pair.
	 *
	 * Controllers can optionally override `getSaveModelAttributeSuccessMessage()`
	 * to show a contextual success toast, while error handling is derived from
	 * the model name by default.
	 *
	 * @method saveModelAttribute
	 * @param {Prometheus.Models} model
	 * @param {String} field
	 * @param {*} value
	 * @public
	 */
	@action async saveModelAttribute(model, field, value) {
		let previous = model.get(field);
		model.set(field, value);

		try {
			let savedModel = await model.save();
			let message = this.getSaveModelAttributeSuccessMessage(
				savedModel,
				field,
				value
			);

			if (message) {
				this.toasts.show({
					text: message,
					kind: 'success',
					duration: 3000,
				});
			}

			return savedModel;
		} catch (error) {
			model.set(field, previous);

			let moduleName = this.getSaveModelAttributeModuleName(model, field);
			if (moduleName) {
				this.errorManager.handleError(error, {
					moduleName: moduleName,
				});
			}

			throw error;
		}
	}

	/**
	 * Returns the module name used by `errorManager` when a single-attribute save
	 * fails. By default we derive this from the Ember Data model name.
	 *
	 * @method getSaveModelAttributeModuleName
	 * @param {Prometheus.Models} model
	 * @return {String|undefined}
	 * @protected
	 */
	getSaveModelAttributeModuleName(model) {
		return model?.constructor?.modelName ?? model?.modelName;
	}

	/**
	 * Optional hook for controllers that want a contextual success message after
	 * `saveModelAttribute()` succeeds.
	 *
	 * @method getSaveModelAttributeSuccessMessage
	 * @return {String|null}
	 * @protected
	 */
	getSaveModelAttributeSuccessMessage() {
		return null;
	}

	/**
	 * This function builds human readable error messages.
	 *
	 * @method _buildMessages
	 * @param validationError
	 * @param module
	 * @for Prometheus.Controllers.Prometheus
	 * @private
	 */
	@action _buildMessages(validationError, module) {
		let messages = this._validationEntries(validationError, module).map(
			({ label, message }, i, all) =>
				`<b>${label}:</b> ${message}` + (i < all.length - 1 ? ' | ' : '')
		);
		return _.join(messages, '<br\\>');
	}

	/**
	 * Builds the same validation messages as plain text (`Label: message | Label: message`), for
	 * toasts, which show text and not markup.
	 *
	 * @method _buildPlainMessages
	 * @param validationError
	 * @param module
	 * @return {String}
	 * @for Prometheus.Controllers.Prometheus
	 * @private
	 */
	_buildPlainMessages(validationError, module) {
		return this._validationEntries(validationError, module)
			.map(({ label, message }) => `${label}: ${message}`)
			.join(' | ');
	}

	/**
	 * Translates each validation error of a module into its field label and message.
	 *
	 * @method _validationEntries
	 * @param validationError
	 * @param module
	 * @return {Array<{label: String, message: String}>}
	 * @for Prometheus.Controllers.Prometheus
	 * @private
	 */
	_validationEntries(validationError, module) {
		let intl = this.intl;
		let defaultErrorTypes = ['required', 'optionality'];

		if (module == undefined) {
			return [];
		}
		return validationError.inner.map((error) => ({
			label: intl.t('views.app.' + module + '.fields.' + error.path),
			message: defaultErrorTypes.includes(error.type)
				? intl.t(`errors.${error.type}`, {})
				: error.errors[0]
		}));
	}

	/**
	 * This function is used to call generateSchemaFromMeta() utility function in order to generate schema
	 * by passing controller's metadata and then pass that array of schemas to setSchemas() method in order
	 * to set each schema in the respective class object.
	 *
	 * @method setupSchema
	 * @protected
	 */
	setupSchema() {
		let schemas = generateSchemaFromMeta(this.metadata);
		this.setSchemas(schemas);
	}

	/**
	 * This function is used to set schema for each section of metadata inside the class object.
	 *
	 * @param {Array} schemas
	 */
	setSchemas(schemas) {
		Object.entries(schemas).forEach(([key, value]) => {
			this[key] = value;
		});
	}

	/**
	 * This function scrolls to the given element and highlights it (if needed).
	 * 
	 * @method scrollAndHighlight
	 * @param {HTMLElement} element
	 * @param {Boolean} isHighlight
	 * @param {Object} options - Options for customizing the highlight effect
	 * @param {String} options.spread - The spread value for the highlight
	 * @param {String} options.blur - The blur value for the highlight
	 * @public
	 */
	scrollAndHighlight(element, isHighlight = false, options = {}) {
		if (element) {
			element.scrollIntoView({ behavior: 'smooth', block: 'center' });
			if (isHighlight) {
				if (options.spread) {
					element.style.setProperty('--highlight-spread', options.spread);
				}
				if (options.blur) {
					element.style.setProperty('--highlight-blur', options.blur);
				}
				
				element.classList.add('highlight-box');
				setTimeout(() => {
					element.classList.remove('highlight-box');
					element.style.removeProperty('--highlight-spread');
					element.style.removeProperty('--highlight-blur');
				}, 4000); 
			}
		}
	}

	/**
	 * This action scrolls to the given element and highlights it (if needed).
	 * 
	 * @method scrollToElement
	 * @param {HTMLElement} element
	 * @param {Boolean} highlight
	 * @public
	 */
	@action scrollToElement(element, highlight = false) {
		if(this.settings.scrollToElement) {
			this.scrollAndHighlight(element, highlight);
			this.settings.scrollToElement = false;
		}
	}

	/**
	 * This property returns the environment configuration.
	 * 
	 * @property env
	 * @type Object
	 * @for Prometheus.Controllers.Prometheus
	 * @public
	 */
	get env() {
		return ENV;
	}
}
