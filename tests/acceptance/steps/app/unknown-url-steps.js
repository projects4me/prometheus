/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import steps from '../steps';

/**
 * Step definitions for the unknown URL feature.
 *
 * @namespace Prometheus.Tests.Steps.App
 */
export default function (assert) {
    return steps(assert)
        .then('The not found page is shown', async function () {
            assert.dom('[data-test-error-404]').exists('The Not found page is rendered');
        })
        .then('The module list is not shown', async function () {
            assert.dom('.module-view').doesNotExist('No generic module list is rendered');
        });
}
