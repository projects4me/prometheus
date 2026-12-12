/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { modifier } from 'ember-modifier';

/**
 * Closes the notifications panel after every route change on a phone, where it is full width and would stay over
 * the new page. On tablet and desktop the panel stays open across navigation. Focus is not moved.
 *
 * Usage: `{{close-notifications-on-navigate this.router this.panel this.viewport}}` with the router,
 * notifications-panel and viewport services.
 *
 * @namespace Prometheus.Modifiers
 */
export default modifier(function closeNotificationsOnNavigate(element, [router, panel, viewport]) {
    const onRouteDidChange = () => {
        if (viewport.isPhone) {
            panel.close();
        }
    };

    router.on('routeDidChange', onRouteDidChange);

    return () => {
        router.off('routeDidChange', onRouteDidChange);
    };
});
