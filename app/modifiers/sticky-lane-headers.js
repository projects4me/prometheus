/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';
import { registerDestructor } from '@ember/destroyable';

/**
 * Keeps the Task Board's lane-header strip in step with the board below it. The strip itself is stuck under the
 * navbar by CSS (`position: sticky`); this modifier handles what CSS cannot:
 *
 * - sets the strip's `top` from the navbar's height;
 * - keeps the header row in step with the board's horizontal scroll. Where the browser has scroll-driven animations
 *   (`animation-timeline`), the strip gets `task-board__head-strip--timeline` and CSS moves the row by the board's
 *   scroll timeline, in the same frame as the scroll; this modifier only keeps `--task-board-scroll-range` (the
 *   board's scroll range) current. Elsewhere it translates the row from the board's scroll event, which can trail
 *   the native scroll by a frame;
 * - copies each lane's width onto its header (ResizeObserver: collapse, peek, window resize);
 * - mirrors the transient `task-board__lane--peek` and `task-board__lane--droppable` lane classes onto the headers.
 *
 * @example
 *      <div class="lane-header-strip" {{sticky-lane-headers}}>
 *
 * @class StickyLaneHeadersModifier
 * @namespace Prometheus.Modifiers
 * @extends Modifier
 */
export default class StickyLaneHeadersModifier extends Modifier {
  /**
   * Whether the browser can drive the header row from the board's scroll timeline. Static so tests can force the
   * scroll-event fallback.
   *
   * @property scrollTimeline
   * @type Boolean
   * @static
   */
  static scrollTimeline =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('animation-timeline', 'scroll()') &&
    CSS.supports('timeline-scope', '--task-board-lanes');

  board = null;
  row = null;
  timeline = false;
  resizeObserver = null;
  mutationObserver = null;
  frame = null;
  onScroll = null;
  onResize = null;

  constructor(owner, args) {
    super(owner, args);
    registerDestructor(this, () => this.teardown());
  }

  modify(element) {
    const board = element.parentElement?.querySelector(
      ':scope > .task-board__lanes',
    );
    if (!board) {
      return;
    }
    if (this.board === board && this.element === element) {
      this.sync();
      return;
    }
    this.teardown();
    this.element = element;
    this.board = board;
    this.row = element.querySelector('.task-board__head-row');
    this.timeline = StickyLaneHeadersModifier.scrollTimeline;
    element.classList.toggle('task-board__head-strip--timeline', this.timeline);

    this.onResize = () => this.schedule();
    if (!this.timeline) {
      this.onScroll = () => this.syncScroll();
      board.addEventListener('scroll', this.onScroll, { passive: true });
    }
    window.addEventListener('resize', this.onResize);

    if (typeof ResizeObserver === 'function') {
      this.resizeObserver = new ResizeObserver(() => this.schedule());
      this.resizeObserver.observe(board);
      board
        .querySelectorAll(':scope > .task-board__lane')
        .forEach((lane) => this.resizeObserver.observe(lane));
    }
    if (typeof MutationObserver === 'function') {
      this.mutationObserver = new MutationObserver(() => this.schedule());
      this.mutationObserver.observe(board, {
        attributes: true,
        attributeFilter: ['class'],
        childList: true,
        subtree: true,
      });
    }
    this.sync();
  }

  /**
   * Coalesces the changes of one frame into a single sync.
   *
   * @method schedule
   */
  schedule() {
    if (this.frame !== null) {
      return;
    }
    this.frame = requestAnimationFrame(() => {
      this.frame = null;
      this.sync();
    });
  }

  sync() {
    if (!this.board) {
      return;
    }
    this.syncTop();
    this.syncWidths();
    this.syncScroll();
  }

  /**
   * Sticks the strip right under the navbar.
   *
   * @method syncTop
   */
  syncTop() {
    const navbar = document.querySelector('.main-header');
    const top = navbar ? Math.round(navbar.getBoundingClientRect().height) : 0;
    this.element.style.top = `${top}px`;
  }

  /**
   * Copies each lane's width and transient state onto its header.
   *
   * @method syncWidths
   */
  syncWidths() {
    const lanes = Array.from(
      this.board.querySelectorAll(':scope > .task-board__lane'),
    );
    // With rows every status has a lane per row, all in one grid column: the first one sizes the head, and the
    // head peeks or takes a drop when any of them does
    const byName = new Map();
    lanes.forEach((lane) => {
      if (this.resizeObserver) {
        this.resizeObserver.observe(lane);
      }
      const name = lane.getAttribute('data-lane-name');
      byName.set(name, [...(byName.get(name) ?? []), lane]);
    });
    byName.forEach((group, name) => {
      const head = this.element.querySelector(
        `[data-lane-head="${CSS.escape(name)}"]`,
      );
      if (!head) {
        return;
      }
      head.style.width = `${group[0].getBoundingClientRect().width}px`;
      ['task-board__lane--peek', 'task-board__lane--droppable'].forEach(
        (cls) => {
          head.classList.toggle(
            cls,
            group.some((lane) => lane.classList.contains(cls)),
          );
        },
      );
    });
  }

  /**
   * Moves the header row with the board's horizontal scroll: through the scroll timeline's range, or directly.
   *
   * @method syncScroll
   */
  syncScroll() {
    if (this.timeline) {
      this.element.style.setProperty(
        '--task-board-scroll-range',
        `${Math.max(0, this.board.scrollWidth - this.board.clientWidth)}px`,
      );
      return;
    }
    if (this.row && this.board) {
      this.row.style.transform = this.board.scrollLeft
        ? `translate3d(${-this.board.scrollLeft}px, 0, 0)`
        : '';
    }
  }

  teardown() {
    if (this.board && this.onScroll) {
      this.board.removeEventListener('scroll', this.onScroll);
    }
    if (this.onResize) {
      window.removeEventListener('resize', this.onResize);
    }
    this.resizeObserver?.disconnect();
    this.mutationObserver?.disconnect();
    if (this.frame !== null) {
      cancelAnimationFrame(this.frame);
    }
    this.element?.classList.remove('task-board__head-strip--timeline');
    this.element?.style.removeProperty('--task-board-scroll-range');
    this.resizeObserver =
      this.mutationObserver =
      this.board =
      this.row =
      this.onScroll =
      this.onResize =
      this.frame =
        null;
  }
}
