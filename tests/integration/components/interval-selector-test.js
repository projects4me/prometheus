import { module, test } from 'qunit';
import { setupRenderingTest } from 'ember-qunit';
import { render } from '@ember/test-helpers';
import { hbs } from 'ember-cli-htmlbars';

module('Integration | Component | interval-selector', function (hooks) {
    setupRenderingTest(hooks);

    test('the day, hour and minute labels never wrap and are centred over their input', async function (assert) {
        await render(hbs`<IntervalSelector />`);

        ['days', 'hours', 'minutes'].forEach((name) => {
            const label = this.element.querySelector(`.${name} label`);
            const input = this.element.querySelector(`.${name} input`);

            assert.strictEqual(getComputedStyle(label).whiteSpace, 'nowrap', `${name} label is nowrap`);

            const labelCentre = label.getBoundingClientRect().left + label.getBoundingClientRect().width / 2;
            const inputCentre = input.getBoundingClientRect().left + input.getBoundingClientRect().width / 2;
            assert.ok(Math.abs(labelCentre - inputCentre) < 2, `${name} label is centred over its input`);
        });
    });
});
