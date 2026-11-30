/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
*/

import AppController from "prometheus/controllers/app";
import { service } from "@ember/service";

/**
 * The index controller for app.index route.
 *
 * @class AppIndexController
 * @namespace Prometheus.Controller
 * @extends AppController
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AppIndexController extends AppController {
	@service intl;

	/**
	 * The greeting of the page head: the part of the day (the user's local time) and the user's first name.
	 *
	 * @property greeting
	 * @type String
	 */
	get greeting() {
		let hour = new Date().getHours();
		let part = hour < 12 ? 'morning' : hour < 18 ? 'afternoon' : 'evening';
		let name = (this.currentUser.user?.name ?? '').trim().split(/\s+/)[0];
		let key = name ? part : `${part}Anonymous`;
		return this.intl.t(`views.app.dashboard.greeting.${key}`, { name });
	}
}
