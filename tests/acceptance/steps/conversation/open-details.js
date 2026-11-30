import { click } from '@ember/test-helpers';

/**
 * The threads split view may be too narrow for every pane (it depends on the test window, e.g. a scrollbar in a long
 * run), so panes shown as strips are opened through these helpers (docs/ui/screens/collab/threads.md, SplitView).
 */

/**
 * Brings the list pane back when it shows as a strip.
 *
 * @method openList
 * @return {Promise<void>}
 */
export async function openList() {
	let strip = document.querySelector('[data-test-split-strip="list"]');
	if (strip) {
		await click(strip);
	}
}

/**
 * Brings the Details pane back: the list gives up its room first, then the Details strip is opened.
 *
 * @method openDetails
 * @return {Promise<void>}
 */
export default async function openDetails() {
	let collapseList = document.querySelector('[data-test-split-collapse="list"]');
	if (collapseList) {
		await click(collapseList);
	}
	let strip = document.querySelector('[data-test-split-strip="info"]');
	if (strip) {
		await click(strip);
	}
}
