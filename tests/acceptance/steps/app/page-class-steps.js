/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { find } from '@ember/test-helpers';
import steps from '../steps';

/**
 * The page root of the page container (AppLayouts::ApplicationContent).
 *
 * @property PAGE_ROOT
 * @type String
 * @final
 * @private
 */
const PAGE_ROOT = '[data-test-page-root]';

/**
 * Step definitions for the route-derived page class feature.
 *
 * @namespace Prometheus.Tests.Steps.App
 */
export default function (assert) {
    return (
        steps(assert)
            .then('The page root should have the class "$name"', async function (name) {
                assert.dom(PAGE_ROOT).hasClass(name);
            })
            .then('The page root should not have the class "$name"', async function (name) {
                assert.dom(PAGE_ROOT).doesNotHaveClass(name);
            })
            .then('The page root should have the default width', async function () {
                let classes = [...find(PAGE_ROOT).classList];
                assert.notOk(
                    classes.some((name) => name.startsWith('app-layouts-application-content__page--')),
                    `Expected no width modifier on the page root, got "${classes.join(' ')}"`
                );
            })
    );
}
