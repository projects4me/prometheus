import { module, test } from "qunit";
import { setupTest } from "ember-qunit";
import EmberObject from "@ember/object";
import { A } from "@ember/array";

module("Unit | Controller | app/project/board", function (hooks) {
  setupTest(hooks);

  function milestoneWith(...statuses) {
    return EmberObject.create({
      id: "m1",
      issues: A(
        statuses.map((status, i) =>
          EmberObject.create({ id: `issue-${i}`, status, priority: "low" })
        )
      ),
    });
  }

  test("openCreateMilestone and closeCreateMilestone toggle the dialog flag", function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    assert.false(controller.createMilestoneOpen);
    controller.openCreateMilestone();
    assert.true(controller.createMilestoneOpen);
    controller.closeCreateMilestone();
    assert.false(controller.createMilestoneOpen);
  });

  test("milestoneList keeps the issues when no statuses are loaded", function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    let milestone = milestoneWith("new", "done");
    controller.setProperties({ milestones: A([milestone]), issueStatuses: [] });

    let [result] = controller.milestoneList;

    assert.strictEqual(result.issues.length, 2);
  });

  test("milestoneList orders issues by the statuses' sortOrder", function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    let milestone = milestoneWith("new", "done");
    controller.setProperties({
      milestones: A([milestone]),
      issueStatuses: [
        { name: "new", sortOrder: 2 },
        { name: "done", sortOrder: 1 },
      ],
    });

    let [result] = controller.milestoneList;

    assert.deepEqual(
      result.issues.map((issue) => issue.status),
      ["done", "new"]
    );
  });

  test("moveIssue moves the issue between milestone lists and saves once", async function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    let from = EmberObject.create({ id: "m1", issues: A([]) });
    let backlog = EmberObject.create({ id: null, milestoneType: "backlog", issues: A([]) });
    let saves = 0;
    let issue = EmberObject.create({
      id: "i1", milestoneId: "m1", status: "new", statusId: "1",
      save() { saves++; return Promise.resolve(); },
    });
    from.issues.pushObject(issue);
    controller.setProperties({ milestones: A([from, backlog]) });
    controller.notify = () => {};

    let result = await controller.moveIssue(issue, { milestoneId: "", statusId: "2", status: "done", assignee: "u2" });

    assert.true(result);
    assert.strictEqual(saves, 1);
    assert.strictEqual(from.issues.length, 0);
    assert.strictEqual(backlog.issues.length, 1);
    assert.strictEqual(issue.milestoneId, null);
    assert.strictEqual(issue.status, "done");
    assert.strictEqual(issue.assignee, "u2");
  });

  test("moveIssue puts the issue back and returns false when the save fails", async function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    let from = EmberObject.create({ id: "m1", issues: A([]) });
    let backlog = EmberObject.create({ id: null, milestoneType: "backlog", issues: A([]) });
    let issue = EmberObject.create({
      id: "i1", milestoneId: "m1", status: "new",
      save() { return Promise.reject(new Error("x")); },
      rollbackAttributes() {},
    });
    from.issues.pushObject(issue);
    controller.setProperties({ milestones: A([from, backlog]) });
    let notified = [];
    controller.notify = (type) => notified.push(type);

    let result = await controller.moveIssue(issue, { milestoneId: "" });

    assert.false(result);
    assert.strictEqual(from.issues.length, 1);
    assert.strictEqual(backlog.issues.length, 0);
    assert.deepEqual(notified, ["error"]);
  });

  test("selectIssue opens the quick view and puts the number in the URL, closing resets both", function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");

    controller.selectIssue({ id: "1", issueNumber: 7 });
    assert.strictEqual(controller.selectedIssue.id, "1");
    assert.strictEqual(controller.issue, "7");

    controller.closeIssueDetails();
    assert.strictEqual(controller.selectedIssue, null);
    assert.strictEqual(controller.issue, null);
  });

  test("changeMilestone puts the open tab in the milestone query param", function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    assert.true(controller.queryParams.includes("milestone"));
    controller.changeMilestone("backlog");
    assert.strictEqual(controller.milestone, "backlog");
    controller.changeMilestone("m2");
    assert.strictEqual(controller.milestone, "m2");
  });

  test("syncActiveMilestone keeps a milestone on the board and drops one that isn't", function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    controller.setProperties({
      milestones: A([EmberObject.create({ id: null, issues: A() }), EmberObject.create({ id: "m1", issues: A() })]),
    });

    controller.milestone = "m1";
    controller.syncActiveMilestone();
    assert.strictEqual(controller.milestone, "m1", "a milestone on the board stays");

    controller.milestone = "backlog";
    controller.syncActiveMilestone();
    assert.strictEqual(controller.milestone, "backlog", "the backlog stays");

    controller.milestone = "gone";
    controller.syncActiveMilestone();
    assert.strictEqual(controller.milestone, null, "a milestone not on the board is dropped");
  });

  test("the milestone query param replaces the history entry and doesn't reload the board", function (assert) {
    let route = this.owner.lookup("route:app/project/board");
    assert.deepEqual(route.queryParams.milestone, { refreshModel: false, replace: true });
  });

  test("the issue query param is registered and doesn't reload the board", function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    let route = this.owner.lookup("route:app/project/board");
    assert.true(controller.queryParams.includes("issue"));
    assert.deepEqual(route.queryParams.issue, { refreshModel: false });
  });

  test("closeIssueDetails clears the issue param", function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    controller._issue = "12";
    controller.selectedIssue = EmberObject.create({ issueNumber: 12 });
    controller.closeIssueDetails();
    assert.strictEqual(controller.issue, null);
    assert.strictEqual(controller.selectedIssue, null);
  });

  test("syncIssueFromUrl opens the board card, closes on an empty param and drops an unknown number", async function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    let card = EmberObject.create({ issueNumber: 7 });
    controller.milestones = A([EmberObject.create({ id: "m1", issues: A([card]) })]);
    let selected = [];
    Object.defineProperty(controller, "selectIssue", {
      value: async (issue) => { selected.push(issue); controller.selectedIssue = issue; },
    });
    controller.findIssueByNumber = (number) => Promise.resolve(number === "7" ? card : null);

    let tick = () => new Promise((resolve) => setTimeout(resolve, 0));
    controller.issue = "7";
    await tick();
    assert.deepEqual(selected, [card], "setting the param (Back/Forward) opens the card");

    await controller.syncIssueFromUrl("7");
    assert.strictEqual(selected.length, 1, "an already open issue isn't reopened");

    await controller.syncIssueFromUrl(null);
    assert.strictEqual(controller.selectedIssue, null, "an empty param closes the quick view");

    controller.issue = "999";
    await tick();
    assert.strictEqual(controller.issue, null, "an unknown number drops the param");

    controller.issue = "abc";
    await tick();
    assert.strictEqual(controller.issue, null, "a non-numeric value drops the param");
  });

  module("updateIssue (drop on a board cell)", function (dropHooks) {
    let cell = (attributes) => {
      let element = document.createElement("div");
      Object.entries({ "data-field-milestone-id": "m1", ...attributes }).forEach(([name, value]) => element.setAttribute(name, value));
      return element;
    };
    let card = () => cell({ "data-field-issue-id": "i1", "data-field-issue-milestone": "m1" });

    dropHooks.beforeEach(function () {
      this.controller = this.owner.lookup("controller:app/project/board");
      this.saved = [];
      let saved = this.saved;
      this.issue = EmberObject.create({
        id: "i1", issueNumber: 5, milestoneId: "m1", status: "new", statusId: "1", assignee: "u1", typeId: "t1", priority: "medium",
        save() {
          let { status, statusId, assignee, typeId, priority, milestoneId } = this;
          saved.push({ status, statusId, assignee, typeId, priority, milestoneId });
          return this.saveResult ?? Promise.resolve();
        },
        rollbackAttributes() {
          this.setProperties(this.original);
        },
      });
      this.issue.original = { status: "new", statusId: "1", assignee: "u1", typeId: "t1", priority: "medium", milestoneId: "m1" };
      this.milestone = EmberObject.create({ id: "m1", issues: A([this.issue]) });
      this.controller.setProperties({ milestones: A([this.milestone]) });
      this.notified = [];
      this.controller.notify = (type) => this.notified.push(type);
    });

    test("status only: another column of the same row saves the status", async function (assert) {
      let result = await this.controller.updateIssue(card(), cell({ "data-field-status": "done", "data-issue-status-id": "3", "data-row-field": "assignee", "data-row-value": "u1" }), cell({}));

      assert.true(result);
      assert.deepEqual(this.saved, [{ status: "done", statusId: "3", assignee: "u1", typeId: "t1", priority: "medium", milestoneId: "m1" }]);
    });

    test("row only: the same column of another row saves the row field", async function (assert) {
      await this.controller.updateIssue(card(), cell({ "data-field-status": "new", "data-issue-status-id": "1", "data-row-field": "priority", "data-row-value": "high" }), cell({}));

      assert.strictEqual(this.saved.length, 1, "one request");
      assert.strictEqual(this.saved[0].priority, "high");
      assert.strictEqual(this.saved[0].status, "new");
    });

    test("both: status and assignee are saved in one request", async function (assert) {
      await this.controller.updateIssue(card(), cell({ "data-field-status": "in_progress", "data-issue-status-id": "2", "data-row-field": "assignee", "data-row-value": "u2" }), cell({}));

      assert.deepEqual(this.saved, [{ status: "in_progress", statusId: "2", assignee: "u2", typeId: "t1", priority: "medium", milestoneId: "m1" }]);
      assert.deepEqual(this.notified, [], "no toast on a successful drop");
    });

    test("Unassigned clears the assignee; No type clears the type", async function (assert) {
      await this.controller.updateIssue(card(), cell({ "data-field-status": "new", "data-row-field": "assignee", "data-row-value": "" }), cell({}));
      assert.strictEqual(this.saved[0].assignee, null);

      await this.controller.updateIssue(card(), cell({ "data-field-status": "new", "data-row-field": "type", "data-row-value": "" }), cell({}));
      assert.strictEqual(this.saved[1].typeId, null);
    });

    test("a rejected save rolls both fields back and shows the error toast", async function (assert) {
      this.issue.saveResult = Promise.reject(new Error("denied"));
      this.issue.saveResult.catch(() => {});

      let result = await this.controller.updateIssue(card(), cell({ "data-field-status": "done", "data-issue-status-id": "3", "data-row-field": "assignee", "data-row-value": "u2" }), cell({}));

      assert.false(result);
      assert.strictEqual(this.issue.status, "new");
      assert.strictEqual(this.issue.assignee, "u1");
      assert.deepEqual(this.notified, ["error"]);
      assert.false(this.controller.isDropSaving, "the next drop is accepted again");
    });

    test("a drop while one is saving, or a drop that changes nothing, is ignored", async function (assert) {
      let finish;
      this.issue.saveResult = new Promise((resolve) => (finish = resolve));
      let first = this.controller.updateIssue(card(), cell({ "data-field-status": "done", "data-issue-status-id": "3" }), cell({}));

      assert.false(this.controller.updateIssue(card(), cell({ "data-field-status": "new", "data-issue-status-id": "1" }), cell({})), "the second drop is ignored");
      finish();
      assert.true(await first);
      assert.strictEqual(this.saved.length, 1);

      assert.false(this.controller.updateIssue(card(), cell({ "data-field-status": "done", "data-issue-status-id": "3" }), cell({})), "the same cell changes nothing");
      assert.strictEqual(this.saved.length, 1);
    });
  });

  test("moveIssue saves a type and priority picked in the Move modal", async function (assert) {
    let controller = this.owner.lookup("controller:app/project/board");
    let issue = EmberObject.create({
      id: "i1", milestoneId: "m1", typeId: "t1", priority: "low",
      save() { return Promise.resolve(); },
    });
    controller.setProperties({ milestones: A([EmberObject.create({ id: "m1", issues: A([issue]) })]) });
    controller.notify = () => {};

    assert.true(await controller.moveIssue(issue, { typeId: "t2", priority: "high" }));
    assert.strictEqual(issue.typeId, "t2");
    assert.strictEqual(issue.priority, "high");
  });
});
