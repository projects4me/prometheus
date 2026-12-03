/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';

/**
 * Page settings of a doc: its title and whether it is locked. Gaia decides who may change what; when it refuses
 * a write the doc is rolled back, the fields show the saved values again and Gaia's error shows at the top of the
 * modal, which stays open.
 *
 * @class DocsSettingsModalComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <Docs::SettingsModal @doc={{this.doc}} @onClose={{this.closeSettings}} @onSaved={{this.saved}} />
 */
export default class DocsSettingsModalComponent extends Component {
	@service intl;

	/** The title in the field. */
	@tracked title = this.args.doc.title ?? '';
	/** Whether the lock switch is on. */
	@tracked locked = Boolean(this.args.doc.locked);
	/** Gaia's error of the last refused save. */
	@tracked error = '';
	/** Whether a save is pending: a second submit is dropped meanwhile. */
	saving = false;

	/** Whether Save is possible: the title is required. */
	get cannotSave() {
		return this.title.trim() === '';
	}

	@action
	setLocked(event) {
		this.locked = event.target.checked;
	}

	/**
	 * Patches the title and the lock. Resolves true (the modal closes) after telling `@onSaved`; otherwise rolls the
	 * doc back, shows Gaia's error and resolves false.
	 *
	 * @method save
	 * @return {Promise<Boolean>}
	 */
	@action
	async save() {
		if (this.saving || this.cannotSave) {
			return false;
		}
		let doc = this.args.doc;
		this.saving = true;
		this.error = '';
		doc.title = this.title.trim();
		doc.locked = this.locked;
		try {
			await doc.save();
		} catch (error) {
			doc.rollbackAttributes();
			if (!this._gone) {
				this.title = doc.title ?? '';
				this.locked = Boolean(doc.locked);
				this.error = error?.errors?.[0]?.detail || error?.errors?.[0]?.title || this.intl.t('components.docs.settingsModal.failed');
			}
			return false;
		} finally {
			this.saving = false;
		}
		// The list refresh must not decide the save result.
		try {
			Promise.resolve(this.args.onSaved?.()).catch(() => {});
		} catch {
			// the doc is saved; the list catches up on its next load
		}
		return true;
	}

	get _gone() {
		return isDestroying(this) || isDestroyed(this);
	}
}
