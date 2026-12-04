/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { action } from '@ember/object';
import { service } from '@ember/service';
import { tracked } from '@glimmer/tracking';
import { isDestroying, isDestroyed } from '@ember/destroyable';
import { VERSION_NAME_MAX_LENGTH } from 'prometheus/utils/docs/collab-messages';

/** The server's failure codes that have their own message; anything else shows the generic one */
const KNOWN_CODES = ['forbidden', 'doc_locked', 'not_found', 'timeout', 'unavailable', 'closed', 'invalid'];

/**
 * Names the current content of the open doc as a version through the collab connection. On success it tells
 * `@onNamed(versionId)` and the modal closes; on a failure a readable message shows in the modal, which stays open.
 * The modal shows busy while the request is pending. A timeout tells `@onTimeout()`, because the server may still
 * name the version after the client gave up.
 *
 * @class DocsNameVersionModalComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 *
 * @example
 * <Docs::NameVersionModal @onClose={{this.close}} @onNamed={{this.named}} @onTimeout={{this.timedOut}} />
 */
export default class DocsNameVersionModalComponent extends Component {
	@service docCollab;
	@service intl;

	/** The name in the field. */
	@tracked name = '';
	/** The readable message of the last failure. */
	@tracked error = '';
	maxLength = VERSION_NAME_MAX_LENGTH;

	/** Whether Save is possible: the trimmed name has 1 to 200 characters. */
	get cannotSave() {
		let length = (this.name ?? '').trim().length;
		return length < 1 || length > this.maxLength;
	}

	@action
	async save() {
		if (this.cannotSave) {
			return false;
		}
		this.error = '';
		let versionId;
		try {
			versionId = await this.docCollab.nameVersion(this.name.trim());
		} catch (error) {
			let code = KNOWN_CODES.includes(error?.code) ? error.code : 'failed';
			if (!this._gone) {
				this.error = this.intl.t(`components.docs.nameVersionModal.errors.${code}`);
			}
			if (code === 'timeout') {
				this.args.onTimeout?.();
			}
			return false;
		}
		if (this._gone) {
			return false;
		}
		try {
			this.args.onNamed?.(versionId);
		} catch {
			// the version is saved; the list catches up on its next load
		}
		return true;
	}

	get _gone() {
		return isDestroying(this) || isDestroyed(this);
	}
}
