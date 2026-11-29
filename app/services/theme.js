/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Service from '@ember/service';
import { tracked } from '@glimmer/tracking';

/**
 * The localStorage key that keeps the user's theme choice. The boot script in app/index.html reads the same key
 * before first paint; keep the two in step.
 *
 * @property THEME_STORAGE_KEY
 * @type String
 * @final
 */
export const THEME_STORAGE_KEY = 'p4m-theme';

/**
 * The media query that tells whether the system prefers dark.
 *
 * @property DARK_QUERY
 * @type String
 * @final
 */
export const DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * The themes a user can choose; anything else in storage means "follow the system".
 *
 * @property THEMES
 * @type Array
 * @final
 */
export const THEMES = ['light', 'dark'];

/**
 * Keeps the theme preference (D9: in the browser) and applies the theme as `data-theme` on the root element, where
 * the dark token set in styles/settings/tokens.scss picks it up. With no choice stored it follows the system
 * preference, live. The boot script in app/index.html applies the same theme before first paint; this service
 * takes over once the app boots. Storage that can't be read means "follow the system"; storage that can't be
 * written just doesn't keep the choice.
 *
 * @class ThemeService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 */
export default class ThemeService extends Service {

    /**
     * The storage to use; localStorage when not set. Reading window.localStorage itself can throw, so it is read
     * lazily.
     *
     * @property storage
     * @type Storage
     * @public
     */
    storage = null;

    /**
     * The matchMedia function to use; window.matchMedia when not set.
     *
     * @property matchMedia
     * @type Function
     * @public
     */
    matchMedia = null;

    /**
     * The element that gets `data-theme`; document.documentElement when not set.
     *
     * @property root
     * @type HTMLElement
     * @public
     */
    root = null;

    /**
     * The user's choice: 'light', 'dark', or null to follow the system.
     *
     * @property preference
     * @type String|null
     * @public
     */
    @tracked preference = null;

    /**
     * Whether the system prefers dark.
     *
     * @property systemDark
     * @type Boolean
     * @public
     */
    @tracked systemDark = false;

    /**
     * The media query list being listened to, while set up.
     *
     * @property _query
     * @type MediaQueryList
     * @private
     */
    _query = null;

    /**
     * The theme in effect: the user's choice, or the system's.
     *
     * @property theme
     * @type String
     * @public
     */
    get theme() {
        return this.preference ?? (this.systemDark ? 'dark' : 'light');
    }

    /**
     * Reads the stored choice and the system preference, applies the theme and follows system changes. Safe to
     * call more than once.
     *
     * @method setup
     * @public
     */
    setup() {
        this.preference = this._read();
        if (!this._query) {
            // A matchMedia that throws must not stop the app booting: treat it as "no system preference".
            try {
                this._query = this._matchMedia()?.(DARK_QUERY) ?? null;
                this._query?.addEventListener?.('change', this._onSystemChange);
            } catch {
                this._query = null;
            }
        }
        this.systemDark = Boolean(this._query?.matches);
        this.apply();
    }

    /**
     * Keeps the user's choice and applies it. null (or anything that isn't a theme) means "follow the system".
     *
     * @method choose
     * @param {String|null} theme
     * @public
     */
    choose(theme) {
        this.preference = THEMES.includes(theme) ? theme : null;
        this._write(this.preference);
        this.apply();
    }

    /**
     * Sets `data-theme` on the root element to the theme in effect.
     *
     * @method apply
     * @public
     */
    apply() {
        this._root()?.setAttribute('data-theme', this.theme);
    }

    /**
     * Stops following the system preference.
     *
     * @method willDestroy
     * @public
     */
    willDestroy() {
        super.willDestroy(...arguments);
        this._query?.removeEventListener?.('change', this._onSystemChange);
        this._query = null;
    }

    /**
     * Follows a change of the system preference.
     *
     * @method _onSystemChange
     * @param {MediaQueryListEvent} event
     * @private
     */
    _onSystemChange = (event) => {
        this.systemDark = Boolean(event.matches);
        this.apply();
    };

    /**
     * The stored choice, or null.
     *
     * @method _read
     * @return {String|null}
     * @private
     */
    _read() {
        try {
            let value = this._storage().getItem(THEME_STORAGE_KEY);
            return THEMES.includes(value) ? value : null;
        } catch {
            return null;
        }
    }

    /**
     * Keeps the choice; null removes it.
     *
     * @method _write
     * @param {String|null} theme
     * @private
     */
    _write(theme) {
        try {
            if (theme) {
                this._storage().setItem(THEME_STORAGE_KEY, theme);
            } else {
                this._storage().removeItem(THEME_STORAGE_KEY);
            }
        } catch {
            // The choice just isn't kept.
        }
    }

    /**
     * The storage to use.
     *
     * @method _storage
     * @return {Storage}
     * @private
     */
    _storage() {
        return this.storage ?? window.localStorage;
    }

    /**
     * The matchMedia function to use, or undefined where there is none.
     *
     * @method _matchMedia
     * @return {Function|undefined}
     * @private
     */
    _matchMedia() {
        return this.matchMedia ?? window.matchMedia?.bind(window);
    }

    /**
     * The element that gets `data-theme`.
     *
     * @method _root
     * @return {HTMLElement}
     * @private
     */
    _root() {
        return this.root ?? document.documentElement;
    }
}
