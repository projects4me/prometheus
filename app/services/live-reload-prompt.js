import Service, { service } from "@ember/service";
import { isTransitionAborted } from "prometheus/utils/live/reload";

/**
 * Route-scoped persistent reload prompts for live events that cannot be safely
 * merged into the currently loaded collection (e.g. a new issue on a filtered
 * board). One prompt is kept per owner; a second `show` for the same owner is
 * ignored until `clear` runs.
 *
 * @class LiveReloadPromptService
 * @namespace Prometheus.Services
 * @extends Ember.Service
 * @author Rana Nouman <ranamnouman@gmail.com>
 * @public
 */
export default class LiveReloadPromptService extends Service {
    /**
     * The banners service that draws the prompts.
     *
     * @property banners
     * @type BannersService
     * @private
     */
    @service banners;

    /**
     * Active banners keyed by owner (controller / service).
     *
     * @property prompts
     * @type Map
     * @for LiveReloadPromptService
     * @private
     */
    prompts = new Map();

    /**
     * Show a persistent "Reload" / "Dismiss" banner for this owner. No-ops
     * when a prompt is already open for the same owner.
     *
     * @method show
     * @param {Object} owner Controller or service that owns the prompt
     * @param {Function} refresh Async callback invoked when the user clicks Reload
     * @param {String} [message] Banner text
     * @returns {Object|undefined} The banner, or the existing one
     * @public
     */
    show(owner, refresh, message = "New data is available. Reload this view?") {
        if (!owner || typeof refresh !== "function" || this.prompts.has(owner)) {
            return this.prompts.get(owner);
        }

        let banner = this.banners.show({
            kind: "info",
            text: message,
            dismissible: false,
            actions: [
                {
                    label: "Reload",
                    onAction: async () => {
                        try {
                            await refresh();
                            this.clear(owner);
                        } catch (error) {
                            if (isTransitionAborted(error)) {
                                console.info(
                                    "Live reload: transition aborted; clearing prompt after successful refresh"
                                );
                                this.clear(owner);
                                return;
                            }
                            if (this.prompts.get(owner) !== banner) {
                                // Cleared while the refresh ran; do not bring the banner back.
                                return;
                            }
                            banner.update({
                                kind: "err",
                                text: "Reload failed. Please try again.",
                            });
                            console.error("Live reload failed", error);
                        }
                    },
                },
                {
                    label: "Dismiss",
                    onAction: () => {
                        this.clear(owner);
                    },
                },
            ],
        });

        this.prompts.set(owner, banner);
        return banner;
    }

    /**
     * Cancel and remove the prompt for the given owner, if any.
     *
     * @method clear
     * @param {Object} owner Controller or service that owns the prompt
     * @returns {void}
     * @public
     */
    clear(owner) {
        let banner = this.prompts.get(owner);
        if (!banner) {
            return;
        }
        this.prompts.delete(owner);
        banner.dismiss();
    }

    /**
     * Cancel every open prompt when the service is destroyed.
     *
     * @method willDestroy
     * @returns {void}
     * @public
     */
    willDestroy() {
        super.willDestroy(...arguments);
        this.prompts.forEach((banner) => banner.dismiss());
        this.prompts.clear();
    }
}
