/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { service } from '@ember/service';

/**
 * The title row of a page (docs/ui/components/page-head.md, design-system §5): the title, which wraps, an optional
 * meta line under it, and the page's actions on the right, which on phones stay on the title row and wrap
 * below it only when they don't fit. On phones (≤600px) a back button to `@backRoute` shows before the title. Its styles are in `layout/page-container.scss`:
 * the page head is part of how the shell frames a page.
 *
 * Usage:
 * ```hbs
 * <AppUi::PageHead @title={{t "views.app.issue.list.title"}} @backRoute="app.project.index" @backModels={{array this.shortCode}}>
 *   <:meta>{{t "views.app.issue.list.count" count=this.total}}</:meta>
 *   <:actions><AppUi::Button …>New issue</AppUi::Button></:actions>
 * </AppUi::PageHead>
 * ```
 *
 * @class AppUiPageHeadComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 */
export default class AppUiPageHeadComponent extends Component {

    /**
     * Translates the default back label.
     *
     * @property intl
     * @type Ember.Service
     * @for AppUiPageHeadComponent
     * @private
     */
    @service intl;

    /**
     * The models of the back route (`@backModels`), none by default.
     *
     * @property backModels
     * @type Array
     * @for AppUiPageHeadComponent
     * @public
     */
    get backModels() {
        return this.args.backModels ?? [];
    }

    /**
     * Whether the back button shows: `@backRoute` is set and every one of its models is loaded. A dynamic route with
     * a missing model would render a dead link.
     *
     * @property showBack
     * @type Boolean
     * @for AppUiPageHeadComponent
     * @public
     */
    get showBack() {
        return Boolean(this.args.backRoute) && this.backModels.every((model) => model !== null && model !== undefined);
    }

    /**
     * The accessible name of the back button: `@backLabel`, or "Back".
     *
     * @property backLabel
     * @type String
     * @for AppUiPageHeadComponent
     * @public
     */
    get backLabel() {
        return this.args.backLabel ?? this.intl.t('views.app.pageHeadBack');
    }
}
