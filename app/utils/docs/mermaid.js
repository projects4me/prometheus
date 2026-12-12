/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Renders the Mermaid source of a diagram block to a sanitized SVG string. Mermaid and DOMPurify are loaded
 * lazily, on the first render, so a page without a diagram never downloads them.
 *
 * Diagram source is user content: Mermaid runs with `securityLevel: 'strict'` (no click handlers, no HTML in
 * labels) and the SVG it returns is sanitized again with DOMPurify before anyone inserts it, so no script, event
 * handler or `javascript:` link from the source reaches the page.
 *
 * @class DocsMermaid
 * @namespace Prometheus.Utils
 * @public
 */

/**
 * The theme variables Mermaid draws with, each read from a `--p4m-…` token on the root element, so a diagram
 * follows the light or dark theme the page has when it renders.
 */
const THEME_TOKENS = {
  background: '--p4m-color-surface',
  primaryColor: '--p4m-color-surface-muted',
  primaryBorderColor: '--p4m-color-border-strong',
  primaryTextColor: '--p4m-color-text',
  secondaryColor: '--p4m-color-surface-hover',
  tertiaryColor: '--p4m-color-surface',
  lineColor: '--p4m-color-text-muted',
  textColor: '--p4m-color-text',
  fontFamily: '--p4m-font-family-sans-serif',
};

/** What DOMPurify keeps of Mermaid's SVG: SVG and its filters only (labels are SVG text, `htmlLabels` is off). */
const SANITIZE_OPTIONS = {
  USE_PROFILES: { svg: true, svgFilters: true },
};

let loading = null;
let renders = 0;

/**
 * Loads Mermaid and DOMPurify once; later calls share the same promise. A failed load is forgotten, so the next
 * render tries again.
 *
 * @method loadLibraries
 * @return {Promise<{mermaid: Object, purify: Object}>}
 * @private
 */
function loadLibraries() {
  if (!loading) {
    loading = Promise.all([import('mermaid'), import('dompurify')]).then(
      ([mermaid, purify]) => ({
        mermaid: mermaid.default ?? mermaid,
        purify: purify.default ?? purify,
      }),
      (error) => {
        loading = null;
        throw error;
      },
    );
  }
  return loading;
}

/**
 * The Mermaid theme variables from the page's current tokens; a token the page doesn't define is left out.
 *
 * @method themeVariables
 * @return {Object}
 * @private
 */
function themeVariables() {
  let style = getComputedStyle(document.documentElement);
  let variables = {};
  for (let [name, token] of Object.entries(THEME_TOKENS)) {
    let value = style.getPropertyValue(token).trim();
    if (value) {
      variables[name] = value;
    }
  }
  return variables;
}

/**
 * Sanitizes an SVG string with DOMPurify (see `SANITIZE_OPTIONS`).
 *
 * @method sanitizeSvg
 * @param {Object} purify DOMPurify
 * @param {String} svg
 * @return {String}
 * @public
 */
export function sanitizeSvg(purify, svg) {
  return purify.sanitize(svg, SANITIZE_OPTIONS);
}

/**
 * Renders Mermaid source to a sanitized SVG string. Rejects with Mermaid's error when the source doesn't parse.
 *
 * @method renderMermaid
 * @param {String} source The diagram's Mermaid source
 * @return {Promise<String>} The SVG markup
 * @public
 */
export async function renderMermaid(source) {
  let { mermaid, purify } = await loadLibraries();
  mermaid.initialize({
    startOnLoad: false,
    securityLevel: 'strict',
    // a parse error rejects; Mermaid draws no error diagram into the page
    suppressErrorRendering: true,
    htmlLabels: false,
    flowchart: { htmlLabels: false },
    theme: 'base',
    themeVariables: themeVariables(),
  });
  renders += 1;
  let { svg } = await mermaid.render(`docs-diagram-${renders}`, source);
  return sanitizeSvg(purify, svg);
}
