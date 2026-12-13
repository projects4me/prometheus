/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Link classification shared by the `{{modify-links}}` modifier and the docs
 * editor's Link mark, so both treat the same hrefs as external.
 *
 * @class Links
 * @namespace App.Utils
 */

/**
 * @method parseHref
 * @param {String} href
 * @return {URL|null} the href resolved against the current page, or null when it is not a URL
 * @public
 */
export function parseHref(href) {
  try {
    return new URL(href ?? '', window.location.href);
  } catch {
    return null;
  }
}

/**
 * @method isWebUrl
 * @param {URL|null} url
 * @return {Boolean} whether the URL is a web page (not mailto:, tel:, javascript: …)
 * @public
 */
export function isWebUrl(url) {
  return (
    Boolean(url) && (url.protocol === 'http:' || url.protocol === 'https:')
  );
}

/**
 * @method isExternalUrl
 * @param {URL|null} url
 * @return {Boolean} whether the URL is a web page on another origin
 * @public
 */
export function isExternalUrl(url) {
  return isWebUrl(url) && url.origin !== window.location.origin;
}

/**
 * @method isInternalUrl
 * @param {URL|null} url
 * @return {Boolean} whether the URL is a web page on the app's origin
 * @public
 */
export function isInternalUrl(url) {
  return isWebUrl(url) && url.origin === window.location.origin;
}
