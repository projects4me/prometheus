/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';

const AI_MODES = ['off', 'asked', 'mine', 'everywhere'];

/**
 * Page settings of a doc: its title, whether it is locked and its AI mode (how far Clio may act). Without
 * doc.update the fields show read-only and there is no Save. Gaia decides who may change what; when it refuses
 * a write the doc is rolled back, the fields show the saved values again and Gaia's error shows at the top of the
 * modal, which stays open.
 *
 * @class DocsSettingsModalComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <Docs::SettingsModal @doc={{this.doc}} @onClose={{this.closeSettings}} @onSaved={{this.saved}} @onDeleted={{this.deleted}} />
 */
export default class DocsSettingsModalComponent extends Component {
	@service intl;
	@service acl;
	@service confirmPrompt;
	@service store;
	@service currentUser;
	@service router;

	/** The title in the field. */
	@tracked title = this.args.doc.title ?? '';
	/** Whether the lock switch is on. */
	@tracked locked = Boolean(this.args.doc.locked);
	/** The AI mode in the field. */
	@tracked aiMode = this.args.doc.aiMode || 'asked';
	/** Gaia's error of the last refused save. */
	@tracked error = '';
	/** Whether a save is pending: a second submit is dropped meanwhile. */
	saving = false;
	/** Whether the delete confirm is on screen: the modal is hidden meanwhile, so one overlay shows. */
	@tracked confirming = false;

	/** The caller's opt-out row of this doc, or null while there is none. */
	@tracked optOut = null;
	/** Whether the opt-out row is loading: the switch is disabled meanwhile. */
	@tracked optOutLoading = true;
	/** Whether the load of the opt-out row failed: an inline error with Retry shows. */
	@tracked optOutLoadFailed = false;
	/** Whether the opt-out switch shows on (follows the row, flips back when Gaia refuses). */
	@tracked optOutOn = false;
	/** Gaia's error of the last refused opt-out toggle. */
	@tracked optOutError = '';
	/** Whether an opt-out request is pending: a second toggle is dropped meanwhile. */
	optOutPending = false;

	constructor() {
		super(...arguments);
		this.loadOptOut();
	}

	/** Whether Save is possible: the title is required. */
	get cannotSave() {
		return this.title.trim() === '';
	}

	/** Whether the person may change the settings: Gaia decides in the end, the form follows doc.update. */
	get canEdit() {
		return this.acl.checkAccess('doc.update');
	}

	/** The modes as select options: label and one-line description. */
	get modeOptions() {
		return AI_MODES.map((value) => this._option(value));
	}

	/** The option of the current mode. */
	get selectedMode() {
		return this._option(this.aiMode);
	}

	_option(value) {
		return {
			value,
			label: this.intl.t(`components.docs.settingsModal.aiModes.${value}.label`),
			description: this.intl.t(`components.docs.settingsModal.aiModes.${value}.description`)
		};
	}

	/** Whether Delete shows: Gaia decides in the end, the button follows doc.delete. */
	get canDelete() {
		return this.acl.checkAccess('doc.delete');
	}

	/**
	 * The switch is blocked while the row loads or when it could not be loaded.
	 *
	 * @method optOutBlocked
	 */
	get optOutBlocked() {
		return this.optOutLoading || this.optOutLoadFailed;
	}

	/**
	 * Loads the caller's opt-out row of the doc. A failure shows the inline error with Retry.
	 *
	 * @method loadOptOut
	 */
	@action
	async loadOptOut() {
		this.optOutLoading = true;
		this.optOutLoadFailed = false;
		try {
			let rows = await this.store.query('docaioptout', {
				query: `((Docaioptout.docId : ${Number(this.args.doc.id)}) AND (Docaioptout.userId : me))`
			});
			if (this._gone) {
				return;
			}
			this.optOut = rows.slice()[0] ?? null;
			this.optOutOn = Boolean(this.optOut);
		} catch {
			if (!this._gone) {
				this.optOutLoadFailed = true;
			}
		} finally {
			if (!this._gone) {
				this.optOutLoading = false;
			}
		}
	}

	/**
	 * Toggles the opt-out at once, apart from Save: on creates the row, off deletes it. When Gaia refuses
	 * the switch returns to its previous state and Gaia's error shows.
	 *
	 * @method toggleOptOut
	 * @param {Event} event
	 */
	@action
	async toggleOptOut(event) {
		if (this.optOutPending || this.optOutBlocked) {
			event.target.checked = this.optOutOn;
			return;
		}
		let wanted = event.target.checked;
		let previous = this.optOut;
		this.optOutPending = true;
		this.optOutError = '';
		this.optOutOn = wanted;
		try {
			if (wanted) {
				let doc = this.args.doc;
				let row = this.store.createRecord('docaioptout', {
					docId: doc.id,
					projectId: doc.projectId,
					userId: this.currentUser.user?.id
				});
				try {
					await row.save();
				} catch (error) {
					row.unloadRecord();
					throw error;
				}
				if (!this._gone) {
					this.optOut = row;
				}
			} else {
				try {
					await previous?.destroyRecord();
				} catch (error) {
					previous.rollbackAttributes();
					throw error;
				}
				if (!this._gone) {
					this.optOut = null;
				}
			}
		} catch (error) {
			if (!this._gone) {
				this.optOutOn = Boolean(previous);
				event.target.checked = this.optOutOn;
				this.optOutError = error?.errors?.[0]?.detail || error?.errors?.[0]?.title || this.intl.t('components.docs.settingsModal.optOutFailed');
			}
		} finally {
			this.optOutPending = false;
		}
	}

	/** Closes the modal and opens the AI usage of this page. */
	@action
	openUsage() {
		this.args.onClose?.();
		this.router.transitionTo('app.project.docs.usage', { queryParams: { doc: String(this.args.doc.id) } });
	}

	@action
	setAiMode(option) {
		this.aiMode = option.value;
	}

	@action
	setLocked(event) {
		this.locked = event.target.checked;
	}

	/**
	 * Patches the title, the lock and the AI mode. Resolves true (the modal closes) after telling `@onSaved`; otherwise rolls the
	 * doc back, shows Gaia's error and resolves false.
	 *
	 * @method save
	 * @return {Promise<Boolean>}
	 */
	@action
	async save() {
		if (this.saving || this.cannotSave || !this.canEdit) {
			return false;
		}
		let doc = this.args.doc;
		this.saving = true;
		this.error = '';
		doc.title = this.title.trim();
		doc.locked = this.locked;
		if (this.aiMode !== (doc.aiMode || 'asked')) {
			doc.aiMode = this.aiMode;
		}
		try {
			await doc.save();
		} catch (error) {
			doc.rollbackAttributes();
			if (!this._gone) {
				this.title = doc.title ?? '';
				this.locked = Boolean(doc.locked);
				this.aiMode = doc.aiMode || 'asked';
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

	/**
	 * Delete doc (the modal's left action): starts the confirm and delete, and returns false so the modal does not
	 * close by itself.
	 *
	 * @method askDelete
	 * @return {Boolean} false
	 */
	@action
	askDelete() {
		if (!this.saving && !this.confirming) {
			this._confirmAndDelete().catch(() => {
				if (!this._gone) {
					this.error = this.intl.t('components.docs.settingsModal.deleteFailed');
				}
			});
		}
		return false;
	}

	/**
	 * Asks to confirm with the doc title, then destroys the doc and tells `@onDeleted`. The modal is hidden while
	 * the confirm shows and the delete is pending. When Gaia refuses, the doc is rolled back and its error shows in
	 * the modal again.
	 *
	 * @method _confirmAndDelete
	 * @private
	 */
	async _confirmAndDelete() {
		let doc = this.args.doc;
		this.confirming = true;
		try {
			let confirmed = await this.confirmPrompt.ask({
				message: 'components.docs.settingsModal.deleteMessage',
				messageParams: { title: doc.title },
				confirmLabel: 'components.docs.settingsModal.delete',
				closeLabel: 'global.form.cancel'
			});
			if (!confirmed || this._gone) {
				return;
			}
			this.error = '';
			try {
				await doc.destroyRecord();
			} catch (error) {
				doc.rollbackAttributes();
				if (!this._gone) {
					this.error = error?.errors?.[0]?.detail || error?.errors?.[0]?.title || this.intl.t('components.docs.settingsModal.deleteFailed');
				}
				return;
			}
			try {
				await this.args.onDeleted?.();
			} catch {
				// the doc is deleted; the list catches up on its next load
			}
		} finally {
			if (!this._gone) {
				this.confirming = false;
			}
		}
	}

	get _gone() {
		return isDestroying(this) || isDestroyed(this);
	}
}
