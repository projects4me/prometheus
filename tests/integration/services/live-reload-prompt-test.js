import { module, test } from "qunit";
import { setupTest } from "ember-qunit";

module("Integration | Service | live-reload-prompt", function (hooks) {
  setupTest(hooks);

  hooks.beforeEach(function () {
    this.banners = this.owner.lookup("service:banners");
    this.service = this.owner.lookup("service:live-reload-prompt");
  });

  const action = (banner, label) => banner.actions.find((item) => item.label === label).onAction;

  test("dedupes per owner and clears after a successful reload", async function (assert) {
    let owner = {};
    let reloads = 0;

    let first = this.service.show(owner, async () => reloads++);
    let second = this.service.show(owner, async () => reloads++);

    assert.strictEqual(first, second, "the route has one persistent prompt");
    assert.strictEqual(this.banners.items.length, 1);
    assert.false(first.dismissible, "it is closed by its own actions");

    await action(first, "Reload")();
    assert.strictEqual(reloads, 1);
    assert.strictEqual(this.banners.items.length, 0, "successful reload clears the prompt");
    assert.notOk(this.service.prompts.has(owner));
  });

  test("treats TransitionAborted as a successful reload", async function (assert) {
    let owner = {};
    let prompt = this.service.show(owner, async () => {
      throw { name: "TransitionAborted", message: "TransitionAborted" };
    });

    await action(prompt, "Reload")();

    assert.strictEqual(this.banners.items.length, 0, "TransitionAborted clears the prompt");
    assert.notOk(this.service.prompts.has(owner));
  });

  test("shows an error when reload genuinely fails", async function (assert) {
    let owner = {};
    let prompt = this.service.show(owner, async () => {
      throw new Error("Network request failed");
    });

    await action(prompt, "Reload")();

    assert.strictEqual(prompt.text, "Reload failed. Please try again.");
    assert.strictEqual(prompt.kind, "err");
    assert.ok(this.service.prompts.has(owner), "prompt stays open for retry");
    assert.strictEqual(this.banners.current, prompt);
  });

  test("a failed reload does not bring back a prompt cleared meanwhile", async function (assert) {
    let owner = {};
    let prompt = this.service.show(owner, async () => {
      this.service.clear(owner);
      throw new Error("boom");
    });

    await action(prompt, "Reload")();

    assert.strictEqual(this.banners.items.length, 0, "the cleared prompt stays gone");
    assert.notOk(this.service.prompts.has(owner));
  });

  test("dismiss clears the route prompt", function (assert) {
    let owner = {};
    this.service.show(owner, () => {});
    let prompt = this.service.prompts.get(owner);

    action(prompt, "Dismiss")();

    assert.strictEqual(this.banners.items.length, 0);
    assert.notOk(this.service.prompts.has(owner));
  });
});
