import { module, test } from "qunit";
import { setupTest } from "ember-qunit";
import EmberObject from "@ember/object";
import Service from "@ember/service";
import { A } from "@ember/array";
import { installFakeHermes, emitDomainEvent } from "../../../../helpers/hermes-fake";

module("Unit | Controller | app/project/issue/page workflow runs", function (hooks) {
  setupTest(hooks);
  installFakeHermes(hooks);

  let toasts;

  hooks.beforeEach(function () {
    toasts = [];
    this.owner.register(
      "service:toasts",
      class extends Service {
        show(options) {
          toasts.push(options);
          return null;
        }
      }
    );
  });

  const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

  function activity(date) {
    return EmberObject.create({ dateCreated: `${date} 10:00:00` });
  }

  /**
   * Wires the controller with a store whose issue queries resolve when the test says so
   */
  function setup(owner, { runs = {}, canOpenWorkflow = true } = {}) {
    let controller = owner.lookup("controller:app.project.issue.page");
    let issue = EmberObject.create({ id: "i1", issueNumber: 7, comments: A([]), activities: [] });
    let queries = [];
    let transitions = [];
    let runReads = [];
    let store = {
      peekRecord: () => null,
      findRecord(type, id) {
        runReads.push({ type, id });
        return runs[id] ? Promise.resolve(runs[id]) : Promise.reject(new Error("not found"));
      },
      query(type, options) {
        let pending = {};
        pending.promise = new Promise((resolve, reject) => {
          pending.resolve = resolve;
          pending.reject = reject;
        });
        queries.push({ type, options, pending });
        return pending.promise;
      },
    };
    Object.defineProperty(controller, "store", { value: store, configurable: true });
    Object.defineProperty(controller, "router", {
      value: { transitionTo: (...args) => transitions.push(args) },
      configurable: true,
    });
    Object.defineProperty(controller, "acl", {
      value: { hasRouteAccess: (name) => canOpenWorkflow && name === "app.workflow.page", checkAccess: () => true },
      configurable: true,
    });
    let activeReads = [];
    Object.defineProperty(controller, "workflowRuns", {
      value: {
        loadActiveRuns(type, id) {
          return new Promise((resolve) => activeReads.push({ type, id, resolve }));
        },
      },
      configurable: true,
    });
    controller.issue = issue;
    controller.activities = {};
    controller.registerHermesIntents("p1");
    return { controller, issue, queries, transitions, runReads, activeReads };
  }

  function finished(runId, meta) {
    return {
      eventName: "workflow.run.finished",
      projectId: "p1",
      resourceType: "workflowRun",
      resourceId: runId,
      actorId: null,
      meta,
    };
  }

  function answer(query, issue, activities) {
    issue.set("activities", activities);
    query.pending.resolve([issue]);
  }

  test("a run on the open issue re-reads it and regroups its activities", async function (assert) {
    let { controller, issue, queries } = setup(this.owner);
    emitDomainEvent(this.owner, finished("r1", { workflowId: "w1", status: "completed", entityType: "issue", entityId: "i1" }));
    await tick();
    assert.strictEqual(queries.length, 1, "the issue is read again");
    assert.strictEqual(queries[0].type, "issue");
    assert.ok(queries[0].options.query.includes("Issue.issueNumber : 7"), "by its number");
    assert.ok(queries[0].options.query.includes("Issue.projectId : p1"), "in the registered project");
    answer(queries[0], issue, [activity("2026-12-14"), activity("2026-12-14"), activity("2026-12-13")]);
    await tick();
    assert.deepEqual(Object.keys(controller.activities).sort(), ["2026-12-13", "2026-12-14"]);
    assert.strictEqual(controller.activities["2026-12-14"].data.length, 2);
    assert.strictEqual(toasts.length, 0, "no toast for a completed run");
  });

  test("a run on another issue or another kind of record is ignored", async function (assert) {
    let { queries } = setup(this.owner);
    emitDomainEvent(this.owner, finished("r1", { workflowId: "w1", status: "failed", entityType: "issue", entityId: "i2" }));
    emitDomainEvent(this.owner, finished("r2", { workflowId: "w1", status: "failed", entityType: "milestone", entityId: "i1" }));
    await tick();
    assert.strictEqual(queries.length, 0);
    assert.strictEqual(toasts.length, 0);
  });

  test("the run is read by id when the event does not name its record", async function (assert) {
    let runs = { r9: EmberObject.create({ workflowId: "w3", status: "completed", entityType: "Issue", entityId: "i1" }) };
    let { queries, runReads } = setup(this.owner, { runs });
    emitDomainEvent(this.owner, finished("r9", { workflowId: "w3", status: "completed" }));
    await tick();
    assert.deepEqual(runReads, [{ type: "workflowrun", id: "r9" }]);
    assert.strictEqual(queries.length, 1, "the open issue is read again");
  });

  test("a run that cannot be read leaves the page as it is", async function (assert) {
    let { queries } = setup(this.owner);
    let warn = console.warn;
    console.warn = () => {};
    try {
      emitDomainEvent(this.owner, finished("missing", { status: "failed" }));
      await tick();
    } finally {
      console.warn = warn;
    }
    assert.strictEqual(queries.length, 0);
    assert.strictEqual(toasts.length, 0);
  });

  test("a failed run toasts with a button to the workflow", async function (assert) {
    let { queries, transitions } = setup(this.owner);
    emitDomainEvent(this.owner, finished("r1", { workflowId: "w1", status: "failed", entityType: "issue", entityId: "i1" }));
    await tick();
    assert.strictEqual(queries.length, 1, "the issue is still read again");
    assert.strictEqual(toasts.length, 1);
    assert.strictEqual(toasts[0].kind, "error");
    assert.ok(toasts[0].actionLabel, "the toast has a button");
    toasts[0].onAction();
    assert.deepEqual(transitions, [["app.workflow.page", "w1"]]);
  });

  test("the failure toast has no button without access to workflows, and test runs do not toast", async function (assert) {
    setup(this.owner, { canOpenWorkflow: false });
    emitDomainEvent(this.owner, finished("r1", { workflowId: "w1", status: "failed", entityType: "issue", entityId: "i1" }));
    emitDomainEvent(this.owner, finished("r2", { workflowId: "w1", status: "failed", test: true, entityType: "issue", entityId: "i1" }));
    await tick();
    assert.strictEqual(toasts.length, 1, "only the real run toasts");
    assert.notOk(toasts[0].actionLabel);
    assert.notOk(toasts[0].onAction);
  });

  test("the newest read wins", async function (assert) {
    let { controller, issue, queries } = setup(this.owner);
    let meta = { workflowId: "w1", status: "completed", entityType: "issue", entityId: "i1" };
    emitDomainEvent(this.owner, finished("r1", meta));
    emitDomainEvent(this.owner, finished("r2", meta));
    await tick();
    assert.strictEqual(queries.length, 2);
    answer(queries[1], issue, [activity("2026-12-14")]);
    await tick();
    queries[0].pending.resolve([EmberObject.create({ id: "i1", activities: [activity("2026-12-01")] })]);
    await tick();
    assert.deepEqual(Object.keys(controller.activities), ["2026-12-14"], "the older answer is dropped");
  });

  test("a read that finishes after leaving the issue is dropped", async function (assert) {
    let { controller, issue, queries } = setup(this.owner);
    emitDomainEvent(this.owner, finished("r1", { workflowId: "w1", status: "completed", entityType: "issue", entityId: "i1" }));
    await tick();
    controller.unregisterHermesIntents();
    answer(queries[0], issue, [activity("2026-12-14")]);
    await tick();
    assert.deepEqual(controller.activities, {});
  });

  test("a Hermes reconnect re-reads the open issue; the first connect does not", async function (assert) {
    let { controller, queries } = setup(this.owner);
    let socket = this.owner.lookup("service:hermes").socket;
    assert.strictEqual(queries.length, 0, "no read on the first connect");
    socket.connected = false;
    socket.simulateConnect();
    await tick();
    assert.strictEqual(queries.length, 1, "read again after the reconnect");
    controller.unregisterHermesIntents();
    socket.connected = false;
    socket.simulateConnect();
    await tick();
    assert.strictEqual(queries.length, 1, "no read once the page left the issue");
  });

  function started(runId, meta) {
    return { ...finished(runId, meta), eventName: "workflow.run.started" };
  }

  test("the active runs of the issue are read on load and again after a reconnect", async function (assert) {
    let { controller, activeReads } = setup(this.owner);
    assert.deepEqual([activeReads[0].type, activeReads[0].id], ["Issue", "i1"], "read for the open issue");
    activeReads[0].resolve([{ id: "r1", workflowId: "w1" }]);
    await tick();
    assert.deepEqual(controller.activeRuns, [{ id: "r1", workflowId: "w1" }]);
    let socket = this.owner.lookup("service:hermes").socket;
    socket.connected = false;
    socket.simulateConnect();
    await tick();
    assert.strictEqual(activeReads.length, 2, "read again after the reconnect");
    activeReads[1].resolve([]);
    await tick();
    assert.deepEqual(controller.activeRuns, [], "a run that ended meanwhile is gone");
  });

  test("a started run on the open issue is added and its finish removes it", async function (assert) {
    let { controller, activeReads } = setup(this.owner);
    activeReads[0].resolve([]);
    await tick();
    emitDomainEvent(this.owner, started("r1", { workflowId: "w1", status: "running", entityType: "issue", entityId: "i1" }));
    emitDomainEvent(this.owner, started("r1", { workflowId: "w1", status: "running", entityType: "issue", entityId: "i1" }));
    emitDomainEvent(this.owner, started("r2", { workflowId: "w1", status: "running", entityType: "issue", entityId: "i2" }));
    await tick();
    assert.deepEqual(controller.activeRuns, [{ id: "r1", workflowId: "w1" }], "once, and not another issue's run");
    emitDomainEvent(this.owner, finished("r1", { workflowId: "w1", status: "completed", entityType: "issue", entityId: "i1" }));
    await tick();
    assert.deepEqual(controller.activeRuns, []);
  });

  test("a run that finished while the read was in flight is not listed", async function (assert) {
    let { controller, activeReads } = setup(this.owner);
    emitDomainEvent(this.owner, finished("r1", { workflowId: "w1", status: "completed", entityType: "issue", entityId: "i1" }));
    await tick();
    activeReads[0].resolve([{ id: "r1", workflowId: "w1" }]);
    await tick();
    assert.deepEqual(controller.activeRuns, []);
  });

  test("a test run does not show the tag", async function (assert) {
    let { controller, activeReads } = setup(this.owner);
    activeReads[0].resolve([]);
    await tick();
    emitDomainEvent(this.owner, started("r1", { workflowId: "w1", status: "running", test: true, entityType: "issue", entityId: "i1" }));
    await tick();
    assert.deepEqual(controller.activeRuns, []);
  });
});
