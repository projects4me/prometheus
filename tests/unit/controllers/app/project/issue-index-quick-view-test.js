import { module, test } from "qunit";
import { setupTest } from "ember-qunit";
import EmberObject from "@ember/object";
import { A } from "@ember/array";

module("Unit | Controller | issue list quick view", function (hooks) {
  setupTest(hooks);

  function setup(owner) {
    let controller = owner.lookup("controller:app/project/issue/index");
    let issues = [EmberObject.create({ id: "7", issueNumber: 7 }), EmberObject.create({ id: "8", issueNumber: 8 })];
    controller.set("model", A(issues));
    return { controller, issues };
  }

  test("opening keeps the row order the list had and the number in the URL state", function (assert) {
    let { controller, issues } = setup(this.owner);

    controller.openIssue(issues[1]);

    assert.strictEqual(controller.selectedIssue, issues[1]);
    assert.deepEqual(controller.quickViewOrder, ["7", "8"]);
    assert.strictEqual(controller.issue, 8);
  });

  test("closing clears the open issue and the URL state", function (assert) {
    let { controller, issues } = setup(this.owner);
    controller.openIssue(issues[0]);

    controller.closeIssue();

    assert.strictEqual(controller.selectedIssue, null);
    assert.strictEqual(controller.issue, 0);
    assert.deepEqual(controller.quickViewOrder, []);
  });

  test("a number in the URL that is on the page opens its row", async function (assert) {
    let { controller, issues } = setup(this.owner);

    await controller.showIssueFromUrl(7);

    assert.strictEqual(controller.selectedIssue, issues[0]);
  });
});
