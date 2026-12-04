/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Counts the suggestions in a doc that came from one Clio request: the distinct suggestion ids (marks and block
 * suggestions) whose `requestId` is the request.
 *
 * @method countSuggestions
 * @param {Node} doc The ProseMirror doc
 * @param {String} requestId
 * @return {Number}
 * @public
 */
export function countSuggestions(doc, requestId) {
  let ids = new Set();
  let wanted = String(requestId);
  let take = (attrs) => {
    if (attrs?.requestId !== undefined && attrs.requestId !== null && String(attrs.requestId) === wanted) {
      ids.add(attrs.id ?? ids.size);
    }
  };
  doc.descendants((node) => {
    take(node.attrs);
    node.marks.forEach((mark) => take(mark.attrs));
  });
  return ids.size;
}
