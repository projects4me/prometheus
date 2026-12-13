/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { parseHref, isExternalUrl } from 'prometheus/utils/links';

/**
 * Replaces the editor's Link mark with one that draws an internal link without
 * `target`/`rel` and an external one with `target="_blank"` and
 * `rel="noopener noreferrer"`. Tiptap's Link gives every link `target="_blank"`,
 * which would make the `{{modify-links}}` modifier leave internal links to the
 * browser (a new tab) instead of routing them inside the app.
 *
 * @method withAppLinks
 * @param {Array<Extension>} extensions The editor's extensions, the Link mark named `link`
 * @return {Array<Extension>}
 * @public
 */
export function withAppLinks(extensions) {
  return extensions.map((extension) =>
    extension.name === 'link'
      ? extension.extend({
          renderHTML(props) {
            let [tag, attributes, ...rest] = this.parent(props);
            let rendered = { ...attributes };
            if (isExternalUrl(parseHref(rendered.href))) {
              rendered.target = '_blank';
              rendered.rel = 'noopener noreferrer';
            } else {
              delete rendered.target;
              delete rendered.rel;
            }
            return [tag, rendered, ...rest];
          },
        })
      : extension,
  );
}
