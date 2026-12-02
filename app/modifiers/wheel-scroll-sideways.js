/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { modifier } from 'ember-modifier';

const LINE_PX = 16;

/**
 * Turns a vertical mouse wheel over a row that overflows sideways into sideways scrolling. The wheel is only taken
 * (preventDefault) while the row can still move that way, so the page scrolls again once the row reaches its end.
 *
 * @class WheelScrollSidewaysModifier
 * @namespace Prometheus.Modifiers
 */
export default modifier(function wheelScrollSideways(list) {
    const onWheel = (event) => {
        if (event.ctrlKey || event.deltaX !== 0 || event.deltaY === 0) {
            return;
        }
        const max = list.scrollWidth - list.clientWidth;
        const canMove = event.deltaY > 0 ? list.scrollLeft < max - 1 : list.scrollLeft > 1;
        if (max <= 0 || !canMove) {
            return;
        }
        let delta = event.deltaY;
        if (event.deltaMode === 1) {
            delta *= LINE_PX;
        } else if (event.deltaMode === 2) {
            delta *= list.clientWidth;
        }
        event.preventDefault();
        list.scrollBy({ left: delta });
    };
    list.addEventListener('wheel', onWheel, { passive: false });
    return () => list.removeEventListener('wheel', onWheel);
});
