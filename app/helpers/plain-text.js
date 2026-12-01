/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { helper } from '@ember/component/helper';

/**
 * Reduces stored html to its plain text (tags removed, entities decoded). The result is a string, so the
 * template escapes it: nothing is ever rendered as html.
 *
 * @method plain-text
 * @param {Array} params the html
 * @returns {String}
 */
export default helper(function plainText([html]) {
    let doc = new DOMParser().parseFromString(`<body>${String(html ?? '')}</body>`, 'text/html');
    doc.body.querySelectorAll('script, style, template').forEach(node => node.remove());
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim();
});
