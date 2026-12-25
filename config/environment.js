/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/* jshint node: true */

/**
 * These are application configurations
 *
 * @param environment
 * @return {{modulePrefix: string, environment: *, rootURL: string, locationType: string, api: {version: string, clientId: string, clientSecret: string, prefix: string, host: string}, app: {list: {pagelimit: number}, logger: {level: string, default: boolean}}, hermes: {url: string}, collab: {url: string}, mnemosyne: {url: string}, emberFullCalendar: {schedulerLicenseKey: string}, EmberENV: {FEATURES: {}, EXTEND_PROTOTYPES: {Date: boolean, Array: boolean}}, APP: {}}}
 */
module.exports = function(environment) {
    let ENV = {
        modulePrefix: 'prometheus',
        environment: environment,
        rootURL: '/',
        locationType: 'history',
        api: {
            version: '1',
            clientId: 'projects4me',
            clientSecret: '06110fb83488715ca69057f4a7cedf93',
            prefix: 'app'
        },
        app:{
            list:{
                pagelimit:20
            },
            logger:{
                level:'DEBUG',
                default:true
            },
            dateFormat: "YYYY-MM-DD",
            notifications: {
                enableNav: true // Controls whether clicking notifications navigates to their links
            },
            upload: {
                maxFileSize: 2097152, // 2MB (general uploads)
                profilePicture: {
                    maxFileSize: 2097152, // 2MB
                    allowedTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
                }
            },
        },
        // Socket.IO origin for the Hermes live-updates relay (see utils/live/url.js)
        hermes: {
            url: process.env.HERMES_URL || 'http://localhost:9000'
        },
        // WebSocket URL of the docs collab server (hermes/collab); empty means not configured (see services/doc-collab.js)
        collab: {
            url: process.env.COLLAB_URL || ''
        },
        // HTTP origin of Mnemosyne's repository API; empty means not configured (see services/mnemosyne.js)
        mnemosyne: {
            url: process.env.MNEMOSYNE_URL || ''
        },
        emberFullCalendar: {
            schedulerLicenseKey: 'GPL-My-Project-Is-Open-Source'
        },
        EmberENV: {
            FEATURES: {
                // Here you can enable experimental features on an ember canary build
                // e.g. 'with-controller': true
            },
            EXTEND_PROTOTYPES: {
                // Prevent Ember Data from overriding Date.parse.
                Date: false,
                // Ember 6 removed the Array prototype extensions; plain arrays must use native methods.
                Array: false
            }
        },

        APP: {
            // Here you can pass flags/options to your application instance
            // when it is created

            // services/bulk.js: most calls one POST /api/v1/bulk may hold; keep it at Gaia's BULK_MAX_REQUESTS (25)
            bulkMaxRequests: 25,

            // Origin of Grafana (Tempo is behind it), for "Open trace" on the run page; empty hides the link (see utils/workflow/run-facts.js)
            grafanaUrl: ''
        },

        'ember-cli-mirage': {
            enabled: false
        },
        
        // reset-password stays reachable when signed in on purpose: the link in the e-mail must work
        // whatever the browser's session is, and it signs nobody in or out.
        publicRoutes: ['reset-password', 'auth-status'],

        // services/session.js: where to go after sign-in, and where the session is
        // persisted ('local-storage', synced across tabs, or 'ephemeral' in memory).
        session: {
            routeAfterAuthentication: 'app',
            store: 'local-storage',
        },
    };

    if (environment === 'development') {
        ENV.api.host = process.env.API_HOST_DEV;
        ENV.hermes.url = process.env.HERMES_URL_DEV || ENV.hermes.url;
        ENV.collab.url = process.env.COLLAB_URL_DEV || ENV.collab.url;
        ENV.mnemosyne.url = process.env.MNEMOSYNE_URL_DEV || ENV.mnemosyne.url;
        ENV.APP.grafanaUrl = process.env.GRAFANA_URL_DEV || ENV.APP.grafanaUrl;
    }

    if (environment === 'test') {
        // Testem prefers this...
        ENV.api.host = "http://test.projects4me";
        ENV.locationType = 'none';
        ENV.app.notifications.enableNav = false;

        // keep test console output quieter
        ENV.APP.LOG_ACTIVE_GENERATION = false;
        ENV.APP.LOG_VIEW_LOOKUPS = false;

        ENV.APP.rootElement = '#ember-testing';
        ENV.APP.autoboot = false;

        ENV['ember-cli-mirage'] = {
            enabled: true
        };

        // tests never share a session through localStorage
        ENV.session.store = 'ephemeral';

        // tests never open a collab websocket (tests/helpers/fake-doc-collab.js)
        ENV.collab.url = '';

        // Mnemosyne is answered by Mirage on a fixed fake host (mirage/route-handlers/mnemosyne.js)
        ENV.mnemosyne.url = 'http://mnemosyne.test';

        // the run page's "Open trace" link is on in tests
        ENV.APP.grafanaUrl = 'http://grafana.test';
    }

    if (environment === 'production') {
        ENV.api.host = process.env.API_HOST_PRODUCTION;;
        ENV.hermes.url = process.env.HERMES_URL_PRODUCTION || ENV.hermes.url;
        ENV.collab.url = process.env.COLLAB_URL_PRODUCTION || ENV.collab.url;
        ENV.mnemosyne.url = process.env.MNEMOSYNE_URL_PRODUCTION || ENV.mnemosyne.url;
        ENV.APP.grafanaUrl = process.env.GRAFANA_URL_PRODUCTION || ENV.APP.grafanaUrl;
    }
    return ENV;
};
