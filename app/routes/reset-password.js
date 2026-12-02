/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Route from '@ember/routing/route';
import ENV from "prometheus/config/environment";
import { service } from "@ember/service";
import { getOwner } from "@ember/owner";

/**
 * The reset password route.
 * 
 * @class ResetPasswordRoute
 * @namespace Prometheus.Routes
 * @extends Ember.Route
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class ResetPasswordRoute extends Route {

    /**
     * The router service provides access to route.
     * 
     * @property router
     * @type Ember.Service
     * @for ResetPasswordRoute
     */
    @service router;

    /**
     * This function is used to validate the reset token before rendering the template.
     * 
     * @param {*} transition 
     */
    async beforeModel(transition) {
        const token = transition.to.queryParams.token;

        if (!(await this.validateResetToken(token))) {
            this.showExpiredLink();
            return this.router.transitionTo('signin');
        }
        this.resetToken = token;
    }

    /**
     * Hands the validated reset token to the controller.
     *
     * @param {Controller} controller
     * @param {*} model
     */
    setupController(controller, model) {
        super.setupController(controller, model);
        controller.resetToken = this.resetToken;
    }

    /**
     * Opens the request step on sign in with the expired-link callout.
     *
     * @method showExpiredLink
     */
    showExpiredLink() {
        const controller = getOwner(this).lookup('controller:signin');
        controller.forgetPassword = true;
        controller.resetLinkExpired = true;
    }

    /**
     * Validates the reset token. Any failure (401, bad body, network error)
     * counts as an invalid token.
     *
     * @param {String} token
     * @return {Promise<Boolean>} whether the token is valid
     */
    async validateResetToken(token) {
        const queryParams = new URLSearchParams({
            token: token,
            validateTokenType: 'reset',
        }).toString();

        let url = `${ENV.api.host}/api/v${ENV.api.version}/resetpassword?${queryParams}`;

        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    'Content-Type': 'application/json',
                }
            });

            if (!response.ok) {
                return false;
            }

            const jsonResponse = await response.json();

            return jsonResponse.valid === 'true';
        } catch {
            return false;
        }
    }
}
