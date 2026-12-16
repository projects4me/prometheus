/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import compare from 'prometheus/utils/transform/functions/compare';
import dates from 'prometheus/utils/transform/functions/dates';
import logic from 'prometheus/utils/transform/functions/logic';
import numbers from 'prometheus/utils/transform/functions/numbers';
import strings from 'prometheus/utils/transform/functions/strings';
import text from 'prometheus/utils/transform/functions/text';

/**
 * The function groups the JavaScript catalog has, each `{ name, definitions }`
 * and named as Gaia's group (`tests/fixtures/transform/catalog/<name>.json`).
 * A new group adds its module here.
 *
 * @property groups
 * @type {Object[]}
 */
export default Object.freeze([compare, dates, logic, numbers, strings, text]);
