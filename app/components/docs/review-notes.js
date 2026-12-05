/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';

/**
 * The Review notes list of a doc: Clio's notes in three groups, open first, then orphaned (their block was
 * deleted), then resolved and dismissed, collapsed. Data in, events out: the page resolves and dismisses.
 *
 * Arguments:
 * - `@groups` (Object) `{open, orphaned, closed}`, from `groupNotes`
 * - `@selectedId` (String, optional) the note picked in the paper
 * - `@canAct` (Boolean) whether the person may resolve or dismiss notes
 * - `@onResolve`, `@onDismiss`, `@onShow` (Function) called with a note id
 *
 * @class DocsReviewNotesComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @public
 */
export default class DocsReviewNotesComponent extends Component {
  /**
   * Whether the doc has no notes at all.
   *
   * @property isEmpty
   * @type Boolean
   * @for DocsReviewNotesComponent
   * @public
   */
  get isEmpty() {
    let { open, orphaned, closed } = this.args.groups;
    return !open.length && !orphaned.length && !closed.length;
  }

  /**
   * The collapsed section of closed notes, for `AppUi::Accordion`; empty when there are none.
   *
   * @property closedSections
   * @type Object
   * @for DocsReviewNotesComponent
   * @public
   */
  get closedSections() {
    let closed = this.args.groups.closed;
    return closed.length ? { closed } : {};
  }
}
