/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Modifier from 'ember-modifier';
import { service } from '@ember/service';
import { registerDestructor } from '@ember/destroyable';
import {
  parseHref,
  isExternalUrl,
  isInternalUrl,
} from 'prometheus/utils/links';

/** The catch-all route that takes any path the app does not know */
const NOT_FOUND_ROUTE = 'not-found';

/**
 * Makes the links in user content (comments, time log descriptions, docs,
 * activity) behave like the app's own links:
 *
 * - an external link opens in a new tab (`target="_blank"`, `rel="noopener noreferrer"`);
 * - a plain primary click on a same-origin link the router recognises goes
 *   through `router.transitionTo` instead of reloading the page.
 *
 * Clicks are handled by one delegated listener on the element, so links added
 * after insert (editor content, re-rendered html) work too. The browser keeps
 * its default for Ctrl/Cmd/Shift/Alt and middle clicks, `download` links, an
 * explicit `target`, paths the router does not recognise (API or file URLs)
 * and a hash on the same page.
 *
 * Pass the rendered content as the first positional argument
 * (`{{modify-links this.html}}`) so the link attributes are set again when it changes.
 *
 * @class ModifyLinksModifier
 * @extends Modifier
 * @namespace App.Modifiers
 * @author Rana Nouman <ranamnouman@gmail.com>
 */
export default class ModifyLinksModifier extends Modifier {
  /**
   * @property router
   * @type RouterService
   */
  @service router;

  /**
   * The element the click listener is on
   *
   * @property element
   * @type Element
   * @private
   */
  element = null;

  /**
   * The content the element shows, read only so the modifier runs again when it changes
   *
   * @property content
   * @type any
   * @private
   */
  content = null;

  /**
   * Sets the link attributes and, on the first run, adds the click listener.
   *
   * @method modify
   * @param {Element} element - The element holding the links
   * @param {Array} positional `[content]`, the content the element shows (optional)
   * @return {void}
   */
  modify(element, positional) {
    this.content = positional[0];
    if (!this.element) {
      this.element = element;
      element.addEventListener('click', this.onClick);
      registerDestructor(this, () =>
        element.removeEventListener('click', this.onClick),
      );
    }
    element.querySelectorAll('a').forEach((link) => this.decorate(link));
  }

  /**
   * Gives an external link the new-tab attributes and takes them off an internal one.
   *
   * @method decorate
   * @param {HTMLAnchorElement} link
   * @return {void}
   * @private
   */
  decorate(link) {
    let url = parseHref(link.getAttribute('href'));
    if (isExternalUrl(url)) {
      markExternal(link);
    } else if (isInternalUrl(url)) {
      link.removeAttribute('target');
      link.removeAttribute('rel');
    }
  }

  /**
   * Routes a plain click on an internal link through the Ember router.
   *
   * @method onClick
   * @param {MouseEvent} event
   * @return {void}
   * @private
   */
  onClick = (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    let link = event.target?.closest?.('a[href]');
    if (
      !link ||
      !this.element?.contains(link) ||
      link.hasAttribute('download')
    ) {
      return;
    }
    let url = parseHref(link.getAttribute('href'));
    if (isExternalUrl(url)) {
      // Links added after the last run (editor content) get the new-tab attributes before the browser opens them
      markExternal(link);
      return;
    }
    let target = link.getAttribute('target');
    if (
      !isInternalUrl(url) ||
      (target && target !== '_self') ||
      isHashOnSamePage(url)
    ) {
      return;
    }
    let path = `${url.pathname}${url.search}${url.hash}`;
    if (!this.recognizes(path)) {
      return;
    }
    event.preventDefault();
    this.router.transitionTo(path);
  };

  /**
   * Whether the path is one of the app's own routes (not the catch-all).
   *
   * @method recognizes
   * @param {String} path
   * @return {Boolean}
   * @private
   */
  recognizes(path) {
    try {
      let routeInfo = this.router.recognize(path);
      return Boolean(routeInfo) && routeInfo.name !== NOT_FOUND_ROUTE;
    } catch {
      return false;
    }
  }
}

/**
 * @method isHashOnSamePage
 * @param {URL} url
 * @return {Boolean} whether the URL only moves to a hash on the current page
 * @private
 */
function isHashOnSamePage(url) {
  let here = window.location;
  return (
    url.hash !== '' &&
    url.pathname === here.pathname &&
    url.search === here.search
  );
}

/**
 * @method markExternal
 * @param {HTMLAnchorElement} link
 * @return {void}
 * @private
 */
function markExternal(link) {
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
}
