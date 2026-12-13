import wideTestContainer from '../../../helpers/wide-test-container';
import { click, currentURL, fillIn, visit } from '@ember/test-helpers';
import { Response } from 'miragejs';
import { register as registerDocassisttotal } from '../../../../mirage/route-handlers/docassisttotal';
import steps from '../steps';

const PAGE = '[data-test-docs-usage]';

function usageUrl(ctx, query) {
    return `/app/project/${ctx.get('currentProject').shortCode}/docs/ai-usage?${query}`;
}

function tableNames() {
    return [...document.querySelectorAll(`${PAGE} [data-test-data-table-cell="name"]`)].map(el => el.textContent.trim());
}

export const given = function () {
    return [
        {
            "AI usage was recorded for that doc and for a doc \"$title\"": (assert, ctx) => async function (title) {
                let project = ctx.get('currentProject');
                let first = ctx.get('currentDoc');
                let second = server.create('doc', { projectId: project.id, title });
                server.db.docassisttotals.remove();
                let row = (doc, day, runKind, values) => server.create('docassisttotal', {
                    projectId: String(project.id), docId: String(doc.id), day, runKind, ...values
                });
                row(first, '2026-12-01', 'asked', { accepted: 3, edited: 1, rejected: 1, expired: 0, optedOutNow: 1 });
                row(first, '2026-12-02', 'proactive', { accepted: 1, edited: 0, rejected: 2, expired: 1, optOuts: 1, optedOutNow: 1 });
                row(second, '2026-12-03', 'asked', { accepted: 2, edited: 0, rejected: 0, expired: 0, optedOutNow: 0 });
                assert.ok(true, 'AI usage rows exist');
            }
        },
        {
            "The AI usage request fails": (assert) => async function () {
                server.get('/docassisttotal', () => new Response(500, {}, { errors: [{ status: '500', title: 'Internal Server Error' }] }));
                assert.ok(true, 'the AI usage request fails');
            }
        },
        {
            "The AI usage request succeeds again": (assert) => async function () {
                registerDocassisttotal(server);
                assert.ok(true, 'the AI usage request succeeds');
            }
        }
    ];
};

export const when = function () {
    return [
        {
            "User opens the AI usage of the project for December": (assert, ctx) => async function () {
                wideTestContainer();
                await visit(usageUrl(ctx, 'from=2026-12-01&to=2026-12-31'));
                assert.ok(true, 'User opens the AI usage');
            }
        },
        {
            "User opens the AI usage of that doc for December": (assert, ctx) => async function () {
                wideTestContainer();
                await visit(usageUrl(ctx, `from=2026-12-01&to=2026-12-31&doc=${ctx.get('currentDoc').id}`));
                assert.ok(true, 'User opens the AI usage of the doc');
            }
        },
        {
            "User opens the AI usage of the project from \"$from\" to \"$to\"": (assert, ctx) => async function (from, to) {
                wideTestContainer();
                await visit(usageUrl(ctx, `from=${from}&to=${to}`));
                assert.ok(true, 'User opens the AI usage for the range');
            }
        },
        {
            "User opens the AI usage from the Docs pages pane": (assert) => async function () {
                await click('[data-test-docs-usage-open]');
                assert.ok(true, 'User opens the AI usage');
            }
        },
        {
            "User opens the AI usage of this page": (assert) => async function () {
                await click('[data-test-docs-settings-usage]');
                assert.ok(true, 'User opens the AI usage of the page');
            }
        },
        {
            "User switches the AI usage to \"$kind\"": (assert) => async function (kind) {
                await click(`[data-test-docs-usage-kind] [data-segmented-value="${kind}"]`);
                assert.ok(true, `User switches to ${kind}`);
            }
        },
        {
            "User removes the page chip of the AI usage": (assert) => async function () {
                await click('[data-test-docs-usage-chip-remove]');
                assert.ok(true, 'User removes the chip');
            }
        },
        {
            "User retries the AI usage": (assert) => async function () {
                await click('[data-test-docs-usage-retry]');
                assert.ok(true, 'User retries');
            }
        },
        {
            "User reloads the AI usage": (assert) => async function () {
                await visit(currentURL());
                assert.ok(true, 'User reloads the page');
            }
        }
    ];
};

export const then = function () {
    return [
        {
            "The AI usage tile \"$key\" shows \"$value\" and \"$detail\"": (assert) => async function (key, value, detail) {
                assert.dom(`[data-test-docs-usage-tile="${key}"] [data-test-stat-tile-value]`).hasText(value);
                assert.dom(`[data-test-docs-usage-tile="${key}"] [data-test-docs-usage-tile-detail]`).hasText(detail);
            }
        },
        {
            "The AI usage tile \"$key\" shows \"$value\"": (assert) => async function (key, value) {
                assert.dom(`[data-test-docs-usage-tile="${key}"] [data-test-stat-tile-value]`).hasText(value);
            }
        },
        {
            "The AI usage table lists \"$names\"": (assert) => async function (names) {
                assert.deepEqual(tableNames(), names.split(', '));
            }
        },
        {
            "The AI usage table lists \"$names\" after the user sets the range to December": (assert) => async function (names) {
                await fillIn('[data-field="docs-usage-from"] input', '2026-12-01');
                await fillIn('[data-field="docs-usage-to"] input', '2026-12-31');
                assert.deepEqual(tableNames(), names.split(', '));
            }
        },
        {
            "The AI usage shows the page chip \"$title\"": (assert) => async function (title) {
                assert.dom('[data-test-docs-usage-chip]').includesText(title);
            }
        },
        {
            "The AI usage shows no page chip": (assert) => async function () {
                assert.dom('[data-test-docs-usage-chip]').doesNotExist();
            }
        },
        {
            "The AI usage page is shown": (assert) => async function () {
                assert.dom(PAGE).exists();
                assert.ok(currentURL().includes('/docs/ai-usage'));
            }
        },
        {
            "The AI usage filters line up": (assert) => async function () {
                const root = `${PAGE} [data-test-docs-usage-filters]`;
                const top = (selector) => document.querySelector(`${root} ${selector}`).getBoundingClientRect().top;
                const labels = ['.field-date__label', '[data-test-segmented-label]', '.field-select__label']
                    .map(top);
                assert.ok(Math.max(...labels) - Math.min(...labels) < 1, `the label rows share one top: ${labels}`);
                const controls = ['.field-date__input', '[data-test-segmented]', '.field-select__control']
                    .map(top);
                assert.ok(Math.max(...controls) - Math.min(...controls) < 1, `the controls share one top: ${controls}`);
                const heights = ['.field-date__input', '[data-test-segmented]', '.field-select__control']
                    .map((selector) => document.querySelector(`${root} ${selector}`).offsetHeight);
                // 3.6rem: 36px where the root font size is 10px (offsetHeight ignores the test container scale)
                const expected = 3.6 * parseFloat(getComputedStyle(document.documentElement).fontSize);
                heights.forEach((height) => assert.ok(Math.abs(height - expected) < 1, `a control is 3.6rem high: ${heights}`));
            }
        },
        {
            "The AI usage shows the empty state": (assert) => async function () {
                assert.dom('[data-test-docs-usage-empty]').exists();
            }
        },
        {
            "The AI usage shows the error": (assert) => async function () {
                assert.dom('[data-test-docs-usage-error]').exists();
            }
        },
        {
            "The AI usage says that From must not be after To": (assert) => async function () {
                await click('[data-field="docs-usage-from"] input');
                await click('[data-field="docs-usage-to"] input');
                assert.dom('[data-field="docs-usage-from"] .field-date__message').includesText('From must not be after');
            }
        }
    ];
};

export default function (assert) {
    return steps(assert);
}
