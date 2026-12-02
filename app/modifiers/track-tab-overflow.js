/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { modifier } from 'ember-modifier';

/**
 * Reports how a scrolling row overflows: `onChange({ list, overflows, canScrollStart, canScrollEnd })`, now and
 * whenever the row scrolls, is resized, or gains or loses children. It only reports; it never scrolls the row.
 *
 * @class TrackTabOverflowModifier
 * @namespace Prometheus.Modifiers
 */
export default modifier(function trackTabOverflow(list, [onChange]) {
    let frame = null;
    const report = () => {
        frame = null;
        const max = list.scrollWidth - list.clientWidth;
        onChange?.({
            list,
            overflows: max > 1,
            canScrollStart: list.scrollLeft > 1,
            canScrollEnd: list.scrollLeft < max - 1,
        });
    };
    const schedule = () => {
        if (frame === null) {
            frame = requestAnimationFrame(report);
        }
    };
    list.addEventListener('scroll', schedule, { passive: true });
    let resizeObserver = null;
    const observeChildren = () => {
        if (resizeObserver) {
            resizeObserver.disconnect();
            resizeObserver.observe(list);
            [...list.children].forEach((child) => resizeObserver.observe(child));
        }
    };
    if (typeof ResizeObserver === 'function') {
        resizeObserver = new ResizeObserver(schedule);
        observeChildren();
    }
    let mutationObserver = null;
    if (typeof MutationObserver === 'function') {
        mutationObserver = new MutationObserver(() => {
            observeChildren();
            schedule();
        });
        mutationObserver.observe(list, { childList: true });
    }
    schedule();
    return () => {
        list.removeEventListener('scroll', schedule);
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
        if (frame !== null) {
            cancelAnimationFrame(frame);
        }
    };
});
