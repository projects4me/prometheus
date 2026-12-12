/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

const ALLOWED_TAGS = ['A', 'B', 'BLOCKQUOTE', 'BR', 'CODE', 'DEL', 'DIV', 'EM', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'I', 'INS', 'LI', 'OL', 'P', 'PRE', 'SECTION', 'SPAN', 'STRONG', 'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD', 'COLGROUP', 'COL', 'U', 'UL'];
// A cell may span rows and columns: colspan/rowspan are kept on th/td, and only as a positive integer.
const SPAN_ATTRIBUTES = ['colspan', 'rowspan'];
// Clio's suggestions (contract 2.2, 2.3): the attributes a suggestion needs, kept only on the tag that uses them
// (an ins/del is a suggestion mark; a section is a proposed block). Everything else is removed.
const MARK_ATTRIBUTES = ['data-suggestion-id', 'data-suggestion-author', 'data-suggestion-source', 'data-suggestion-authorid', 'data-suggestion-actedfor', 'data-suggestion-requestid', 'data-suggestion-createdat'];
const SUGGESTION_ATTRIBUTES = {
    INS: MARK_ATTRIBUTES,
    DEL: MARK_ATTRIBUTES,
    SECTION: [...MARK_ATTRIBUTES, 'data-proposed-block', 'data-op', 'data-block-id', 'data-streaming', 'data-suggestion-reason']
};
// Deltos saves a diagram as <pre data-type="diagram" data-language="mermaid">: kept on a PRE only, and only these values.
const DIAGRAM_TYPE = 'diagram';
const DIAGRAM_LANGUAGES = ['mermaid'];
const DROPPED_TAGS = ['SCRIPT', 'STYLE', 'IFRAME', 'OBJECT', 'EMBED', 'TEMPLATE'];

/**
 * Reduces stored html to a safe subset: unknown tags are unwrapped, scripts are dropped, all attributes are
 * removed except a safe href on links, the suggestion attributes and a diagram block's type and language (on a pre).
 *
 * @method sanitizeHtml
 * @param {String} html
 * @returns {String}
 */
export default function sanitizeHtml(html) {
    let doc = new DOMParser().parseFromString(`<body>${html ?? ''}</body>`, 'text/html');
    clean(doc.body);
    return doc.body.innerHTML;
}

function clean(parent) {
    [...parent.childNodes].forEach(node => {
        if (node.nodeType === 8) {
            node.remove();
        } else if (node.nodeType === 1) {
            if (DROPPED_TAGS.includes(node.tagName)) {
                node.remove();
                return;
            }
            clean(node);
            if (!ALLOWED_TAGS.includes(node.tagName)) {
                node.replaceWith(...node.childNodes);
                return;
            }
            let href = node.tagName === 'A' ? node.getAttribute('href') : null;
            let kept = [...node.attributes].filter(attribute => (SUGGESTION_ATTRIBUTES[node.tagName] ?? []).includes(attribute.name))
                .map(attribute => [attribute.name, attribute.value]);
            if (node.tagName === 'PRE' && node.getAttribute('data-type') === DIAGRAM_TYPE) {
                kept.push(['data-type', DIAGRAM_TYPE]);
                let language = node.getAttribute('data-language');
                if (DIAGRAM_LANGUAGES.includes(language)) {
                    kept.push(['data-language', language]);
                }
            }
            if (node.tagName === 'TH' || node.tagName === 'TD') {
                SPAN_ATTRIBUTES.forEach(name => {
                    let value = node.getAttribute(name)?.trim();
                    if (/^[1-9]\d{0,2}$|^1000$/.test(value ?? '')) {
                        kept.push([name, value]);
                    }
                });
            }
            [...node.attributes].forEach(attribute => node.removeAttribute(attribute.name));
            kept.forEach(([name, value]) => node.setAttribute(name, value));
            if (href && /^(https?:|mailto:|\/|#)/i.test(href.trim())) {
                node.setAttribute('href', href);
                node.setAttribute('rel', 'noopener noreferrer');
            }
        }
    });
}
