/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { STROKE_WIDTH, VIEW_BOX, iconGlyph } from 'prometheus/utils/icon-set';

/**
 * The markup of `AppUi::Icon`, `AppUi::Button` and `AppUi::Callout` built as plain DOM, for the Docs editor's
 * ProseMirror node views (a node view is DOM ProseMirror owns, not a template). Same classes and structure as the
 * components, so they look and theme the same.
 *
 * @class DocsNodeViewUi
 * @namespace Prometheus.Utils
 * @public
 */

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * `AppUi::Icon` markup: the `<i class="app-ui-icon">` with its SVG drawing, hidden from assistive technology.
 *
 * @method uiIcon
 * @param {String} name An icon name of `utils/icon-set.js`
 * @param {String} [className] Extra class
 * @return {HTMLElement}
 * @public
 */
export function uiIcon(name, className) {
  let icon = document.createElement('i');
  icon.className = className ? `app-ui-icon ${className}` : 'app-ui-icon';
  icon.setAttribute('data-icon', name);
  icon.setAttribute('aria-hidden', 'true');
  let glyph = iconGlyph(name);
  if (glyph) {
    let svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'app-ui-icon-svg');
    svg.setAttribute('viewBox', VIEW_BOX);
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', STROKE_WIDTH);
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('focusable', 'false');
    svg.setAttribute('aria-hidden', 'true');
    let group = document.createElementNS(SVG_NS, 'g');
    if (glyph.transform) {
      group.setAttribute('transform', glyph.transform);
    }
    let path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', glyph.d);
    group.append(path);
    if (glyph.fill) {
      let fill = document.createElementNS(SVG_NS, 'path');
      fill.setAttribute('d', glyph.fill);
      fill.setAttribute('fill', 'currentColor');
      fill.setAttribute('stroke', 'none');
      group.append(fill);
    }
    svg.append(group);
    icon.append(svg);
  }
  return icon;
}

/**
 * `AppUi::Button` markup (`@size="sm"`). Pressing it keeps the editor's selection; the click calls `onClick`.
 *
 * @method uiButton
 * @param {Object} options `{ variant, icon, label, onClick }`; `variant` defaults to `default`
 * @return {HTMLButtonElement}
 * @public
 */
export function uiButton({ variant = 'default', icon, label, onClick }) {
  let button = document.createElement('button');
  button.type = 'button';
  button.className = `app-ui-button app-ui-button--${variant} app-ui-button--sm`;
  setButtonContent(button, { icon, label });
  // keep the editor's selection: the button acts, it does not move the cursor
  button.addEventListener('mousedown', (event) => event.preventDefault());
  button.addEventListener('click', (event) => {
    event.preventDefault();
    onClick?.(event);
  });
  return button;
}

/**
 * Replaces a `uiButton`'s icon and label.
 *
 * @method setButtonContent
 * @param {HTMLButtonElement} button
 * @param {Object} content `{ icon, label }`
 * @return {void}
 * @public
 */
export function setButtonContent(button, { icon, label }) {
  button.replaceChildren(...(icon ? [uiIcon(icon)] : []), document.createTextNode(label));
}

/**
 * `AppUi::Callout` markup (no title, no actions, not dismissable) with its variant's icon.
 *
 * @method uiCallout
 * @param {String} variant `danger` (role alert) or `info`
 * @param {String} text The message
 * @return {HTMLElement}
 * @public
 */
export function uiCallout(variant, text) {
  let callout = document.createElement('div');
  callout.className = `app-ui-callout app-ui-callout--${variant}`;
  callout.setAttribute('role', variant === 'danger' ? 'alert' : 'status');
  callout.setAttribute('data-test-callout', variant);
  let body = document.createElement('div');
  body.className = 'app-ui-callout__body';
  let message = document.createElement('div');
  message.className = 'app-ui-callout__text';
  message.setAttribute('data-test-callout-text', '');
  message.textContent = text;
  body.append(message);
  callout.append(
    uiIcon(variant === 'danger' ? 'times-circle' : 'info-circle', 'app-ui-callout__icon'),
    body,
  );
  return callout;
}

/**
 * The drawn diagram: the figure that holds a renderer's sanitized SVG.
 *
 * @method uiDiagramFigure
 * @param {String} svg The SVG markup, already sanitized by the renderer (utils/docs/mermaid.js)
 * @param {String} label The accessible label
 * @return {HTMLElement}
 * @public
 */
export function uiDiagramFigure(svg, label) {
  let figure = document.createElement('div');
  figure.className = 'docs-diagram__figure';
  figure.setAttribute('role', 'img');
  figure.setAttribute('aria-label', label);
  figure.innerHTML = svg;
  return figure;
}
