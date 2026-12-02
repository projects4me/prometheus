/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { DEFAULT_VIEW } from 'prometheus/utils/calendar/range';

/**
 * The calendar's URL params (a `UrlState` schema): the view (`month`, `week`, `day`), the date it shows
 * (`YYYY-MM-DD`, empty for today) and the active search.
 *
 * @property CALENDAR_PARAMS
 * @type Object
 * @module Utils.Calendar
 */
export const CALENDAR_PARAMS = Object.freeze({
	view: { default: DEFAULT_VIEW, type: 'string' },
	date: { default: '', type: 'string' },
	query: { default: '', type: 'string' },
	searchId: { default: '', type: 'string' }
});
