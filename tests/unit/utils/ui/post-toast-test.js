import { module, test } from "qunit";
import { setupTest } from "ember-qunit";
import { postToast } from "prometheus/utils/ui/post-toast";

module("Unit | Utility | ui/post-toast", function (hooks) {
    setupTest(hooks);

    hooks.beforeEach(function () {
        this.intl = this.owner.lookup("service:intl");
        this.intl.t = (key, values = {}) => `${key}:${values.user ?? ""}`;
        this.toasts = this.owner.lookup("service:toasts");
    });

    test("posts the translated message with interpolation values to the toasts service", function (assert) {
        postToast(this.intl, "some.key", "info", { user: "Ann" });

        assert.strictEqual(this.toasts.items.length, 1);
        assert.strictEqual(this.toasts.items[0].text, "some.key:Ann");
        assert.strictEqual(this.toasts.items[0].kind, "info");
    });

    test("maps the Messenger types onto the toast kinds, success by default", function (assert) {
        postToast(this.intl, "a");
        postToast(this.intl, "b", "error");

        assert.deepEqual(
            this.toasts.items.map((toast) => toast.kind),
            ["ok", "err"]
        );
    });

    test("keeps markup in the text as text", function (assert) {
        this.intl.t = () => "<b>x</b>";

        postToast(this.intl, "some.key");

        assert.strictEqual(this.toasts.items[0].text, "<b>x</b>");
    });

    test("does nothing without an intl service that has an owner", function (assert) {
        assert.strictEqual(postToast({ t: () => "x" }, "some.key"), null);
        assert.strictEqual(postToast(null, "some.key"), null);
        assert.strictEqual(this.toasts.items.length, 0);
    });
});
