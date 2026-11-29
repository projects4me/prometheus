/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';

/**
 * Shows the question of the confirm-prompt service in a modal. Rendered once, in the application template.
 *
 * @class AppUiConfirmHostComponent
 * @extends Component
 * @public
 */
export default class AppUiConfirmHostComponent extends Component {
	@service confirmPrompt;
}
