/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

const INPUT_PATH = /config\.inputs\.([^.\s:]+)((?:\.[^.\s:]+)*)\s*[:-]?\s*/;

/**
 * Gaia's refusal of a connector action step names the input in its message by path (`config.inputs.summary.expr...`).
 * This reads those messages back onto their inputs.
 *
 * @class InputErrors
 * @namespace Prometheus.Utils.Workflow
 */

/**
 * @method inputErrorsOf
 * @param {Array} messages the step's error messages from Gaia
 * @return {Object} the message of each input a message names, by input name; the whole message is kept
 * @public
 */
export function inputErrorsOf(messages = []) {
    let errors = {};
    (messages ?? []).forEach(message => {
        let match = INPUT_PATH.exec(String(message));
        if (match && !errors[match[1]]) {
            errors[match[1]] = String(message);
        }
    });
    return errors;
}
