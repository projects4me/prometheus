/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';
import { registerDestructor } from '@ember/destroyable';

/**
 * Puts a class on `<body>` while a condition holds, and takes it off when the element leaves the page.
 *
 * @class BodyClassModifier
 * @namespace Prometheus.Modifiers
 * @example
 * <aside {{body-class "notifications-sidebar-open" this.panel.isOpen}}>…</aside>
 */
export default class BodyClassModifier extends Modifier {
    /**
     * The body's class list, kept once the modifier is installed
     *
     * @property classes
     * @type DOMTokenList|null
     * @private
     */
    classes = null;

    /**
     * The class this modifier manages
     *
     * @property name
     * @type String|null
     * @private
     */
    name = null;

    modify(element, [name, on]) {
        if (!this.classes) {
            this.classes = element.ownerDocument.body.classList;
            registerDestructor(this, () => this.name && this.classes.remove(this.name));
        }
        if (this.name && this.name !== name) {
            this.classes.remove(this.name);
        }
        this.name = name;
        this.classes.toggle(name, Boolean(on));
    }
}
