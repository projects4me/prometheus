/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';
import { action } from '@ember/object';

/**
 * This component is used to render the notifications sidebar
 * 
 * @class AppLayoutsNotificationsSidebarComponent
 * @namespace Prometheus.Components
 * @extends Ember.Component
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class AppLayoutsNotificationsSidebarComponent extends Component {
    /**
     * The pub-sub service for handling event communication
     *
     * @property pubSub
     * @type Service
     * @public
     */
    @service('pub-sub') pubSub;

    /**
     * The notifications service
     *
     * @property notifications
     * @type Service
     * @public
     */
    @service('notifications') notifications;

    /**
     * Whether the panel is open; the body class `notifications-sidebar-open` follows it
     *
     * @property panel
     * @type NotificationsPanelService
     * @public
     */
    @service('notifications-panel') panel;

    /**
     * The router, whose route changes close the panel on a phone
     *
     * @property router
     * @type Service
     * @public
     */
    @service('router') router;

    /**
     * The viewport, which tells whether the panel is full width (phone)
     *
     * @property viewport
     * @type ViewportService
     * @public
     */
    @service('viewport') viewport;
  
    /**
     * Constructor for the notifications sidebar component
     * Subscribes to toggle events when component is initialized
     */
    constructor() {
      super(...arguments);
      this.pubSub.on('toggle-notifications-sidebar', this, this.toggleSidebar);
    }
    
    /**
     * Toggles the notifications sidebar (the `notifications-panel` service; the template puts the
     * 'notifications-sidebar-open' class on the document body while it is open)
     *
     * @method toggleSidebar
     * @public
     */
    @action
    toggleSidebar() {
      this.panel.toggle();
    }
    
    /**
     * Cleanup method called when component is destroyed
     * Unsubscribes from pub-sub events and closes the panel, so an open sidebar does not outlive the component (the
     * body-class modifier takes the class off)
     */
    willDestroy() {
      super.willDestroy();
      // Clean up subscription
      this.pubSub.off('toggle-notifications-sidebar', this, this.toggleSidebar);
      this.panel.close();
    }    

    /**
     * Marks all notifications as read by calling the notifications service
     * 
     * @method markAllAsRead
     * @public
     * @action
     */
    @action
    markAllAsRead() {
      this.notifications.markAllAsRead();
    }
    
    /**
     * Loads more notifications by calling the notifications service
     * Used by the infinite scroll component to load additional notifications
     * 
     * @method loadMoreNotifications
     * @public
     * @action
     * @async
     * @return {Promise} Promise that resolves when notifications are loaded
     */
    @action
    async loadMoreNotifications() {
      return await this.notifications.loadNotifications(...arguments);
    }
}
