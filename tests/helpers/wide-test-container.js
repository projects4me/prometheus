/**
 * Gives the app a desktop-sized container. The ideas page is a split view that collapses a pane to a strip when the
 * container is too narrow, and earlier scenarios of a full run can leave #ember-testing narrow.
 *
 * @module tests/helpers/wide-test-container
 */
export default function wideTestContainer() {
    [document.querySelector('#ember-testing'), document.querySelector('#ember-testing-container')].forEach((root) => {
        if (root) {
            root.style.width = '1280px';
        }
    });
}
