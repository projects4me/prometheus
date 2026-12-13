# Test conventions

## Closing a modal

A native `dialog` fires `close` in a task after `dialog.close()`, so `settled()` can resolve while the modal is still rendered. An assertion straight after closing a modal (`assert.dom(...).doesNotExist()`) then fails at random.

- In step code, `await waitForModalClosed(selector?)` from `tests/acceptance/steps/common-steps/modal-steps.js` before asserting. It waits until the selector (default: any `dialog.app-ui-modal`) is gone and fails with `"<selector> still open"` after 3 s. Never swallow the timeout with `.catch(() => {})`.
- In a feature file, use the step `And The modal is closed` for the generic `AppUi::Modal`. A modal with its own selector keeps its own step, which calls `waitForModalClosed(selector)`.
- Confirm prompts (`[data-test-confirm-prompt]`) are modals too: wait for them the same way.
