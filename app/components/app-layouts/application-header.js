/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { service } from '@ember/service';
import { action } from '@ember/object';
import AppComponent from '../app';

/**
 * This component is used to render the application header
 *
 * @class ApplicationHeader
 * @namespace Prometheus.Components
 * @extends Ember.Component
 * @author Hammad Hassan <gollomer@gmail.com>
 */
export default class ApplicationHeaderComponent extends AppComponent {

    /**
     * The notifications service
     *
     * @property notifications
     * @type Service
     * @for ApplicationHeader
     * @private
     */
    @service notifications;

    /**
     * The theme service (light or dark, kept in the browser)
     *
     * @property theme
     * @type Ember.Service
     * @for ApplicationHeader
     * @private
     */
    @service theme;
    /**
     * The pub-sub service
     *
     * @property pubSub
     * @type Service
     * @for ApplicationHeader
     * @public
     */
    @service('pub-sub') pubSub;

    /**
     * The sidebar service behind the sidebar toggle
     *
     * @property sidebar
     * @type Service
     * @for ApplicationHeader
     * @public
     */
    @service sidebar;

    /**
     * Sign-In eligibility shared with the sign-in route.
     *
     * @property signInControl
     * @type Ember.Service
     * @for ApplicationHeader
     * @private
     */
    @service('sign-in-control') signInControl;
    
    /**
     * This function returns session object
     *
     * @method get
     * @public
     */
    get session() {
        return this.args.session;
    }

    /**
     * This function returns 'invalidateSession' property coming from parent(app.js) as an argument in order to
     * invalidate the session and signout user from app
     *
     * @method get
     * @public
     */
    get invalidateSession() {
        return this.args.invalidateSession;
    }

    /**
     * This function returns user profile
     *
     * @method get
     * @public
     */
    get userProfile() {
        return this.args.userProfile;
    }

    /**
     * This function is used to forward the signOut function
     *
     * @method signOut
     * @for ApplicationHeader
     * @public
     */
    @action signOut() {
        if (typeof this.invalidateSession === 'function') {
            this.invalidateSession();
            sessionStorage.removeItem('projectId');
        }
    }

    /**
     * This function is used to forward the user profile function
     *
     * @method viewProfile
     * @for ApplicationHeader
     * @public
     */
    @action viewProfile() {
        if (typeof this.userProfile === 'function') {
            this.userProfile();
        }
    }

    /**
     * Whether the header Sign-In control is interactive.
     *
     * @property isHeaderSignInEnabled
     * @type Boolean
     */
    get isHeaderSignInEnabled() {
        return this.signInControl.isHeaderSignInEnabled;
    }

    /**
     * Routes to the sign-in page when the control is enabled.
     *
     * @method signIn
     * @for ApplicationHeader
     * @public
     */
    @action signIn() {
        if (!this.signInControl.isHeaderSignInEnabled) {
            return;
        }

        this.router.transitionTo('signin');
    }

    /**
     * Whether the dark theme is in effect
     *
     * @property isDark
     * @type Boolean
     * @for ApplicationHeader
     * @public
     */
    get isDark() {
        return this.theme.theme === 'dark';
    }

    /**
     * Switches between the light and the dark theme and keeps the choice
     *
     * @method toggleTheme
     * @for ApplicationHeader
     * @public
     */
    @action
    toggleTheme() {
        this.theme.choose(this.isDark ? 'light' : 'dark');
    }

    /**
     * This function is used to toggle the notifications sidebar
     *
     * @method toggleNotificationsSidebar
     * @for ApplicationHeader
     * @public
     */
    @action
    toggleNotificationsSidebar() {
        this.pubSub.trigger('toggle-notifications-sidebar');
    }

}
