import { Rule } from 'ember-template-lint';
import compatClasses, { iconFontClasses } from './compat-classes.mjs';

/**
 * Severity per class, built from compat-classes.mjs: `{ btn: { file: 'components/_buttons.scss', severity: 1 } }`.
 * 1 is a warning, 2 an error (ember-template-lint's numbers).
 *
 * @param {object} list the compat-classes.mjs export
 * @returns {Map<string, {file: string, severity: number}>}
 */
function indexClasses(list) {
  const index = new Map();
  for (const [file, { warn = [], error = [] }] of Object.entries(list)) {
    for (const name of warn) index.set(name, { file, severity: 1 });
    for (const name of error) index.set(name, { file, severity: 2 });
  }
  return index;
}

/** Attributes and curly hash keys whose value is a class list. */
const CLASS_KEYS = new Set(['class', '@class']);

/** Helpers whose string-literal params end up in the class value; any other helper's literals are not classes. */
const VALUE_HELPERS = new Set(['concat', 'if', 'unless', 'or', 'and']);

/**
 * Builds the rule for a class list; the default export uses compat-classes.mjs.
 *
 * @param {object} list in the shape of compat-classes.mjs
 * @returns {typeof Rule}
 */
export function createRule(list) {
  const CLASSES = indexClasses(list);

  /**
   * Reports uses of the foundation's compatibility-layer classes (docs/ui/design-system.md section 17): in `class` and
   * `@class` attributes and `class=` hash pairs, as plain text, in `"a {{b}}"` concatenations and in string literals
   * passed to `concat`, `if`, `unless`, `or` and `and`. A token glued to a dynamic part (`col-md-{{size}}`) is only
   * part of a class name, so it is skipped.
   *
   * @class NoCompatClasses
   * @extends Rule
   */
  class NoCompatClasses extends Rule {
    visitor() {
      return {
        ElementNode(node) {
          for (const attribute of node.attributes) {
            if (CLASS_KEYS.has(attribute.name))
              this.checkValue(attribute.value, false, false);
          }
        },
        MustacheStatement(node) {
          this.checkHash(node);
        },
        BlockStatement(node) {
          this.checkHash(node);
        },
        // (component "x" class="btn"), (hash class="btn")
        SubExpression(node) {
          this.checkHash(node);
        },
      };
    }

    /**
     * Checks the `class=` pair of a curly invocation (`{{my-thing class="btn"}}`).
     *
     * @method checkHash
     * @param {object} node a MustacheStatement or BlockStatement
     */
    checkHash(node) {
      for (const pair of node.hash?.pairs ?? []) {
        if (CLASS_KEYS.has(pair.key)) this.checkValue(pair.value, false, false);
      }
    }

    /**
     * Walks one value node of a class list.
     *
     * @method checkValue
     * @param {object} node TextNode, ConcatStatement, MustacheStatement, SubExpression or StringLiteral
     * @param {boolean} gluedStart the value directly follows a dynamic or partial part (no whitespace in between)
     * @param {boolean} gluedEnd the value is directly followed by one
     */
    checkValue(node, gluedStart, gluedEnd) {
      switch (node.type) {
        case 'TextNode':
          this.checkText(node, node.chars, gluedStart, gluedEnd);
          break;
        case 'StringLiteral':
          this.checkText(node, node.value, gluedStart, gluedEnd);
          break;
        case 'ConcatStatement':
          this.checkParts(
            node.parts,
            gluedStart,
            gluedEnd,
            (part) => part.type === 'TextNode' && part.chars,
          );
          break;
        case 'MustacheStatement':
        case 'SubExpression':
          this.checkHelper(node, gluedStart, gluedEnd);
          break;
      }
    }

    /**
     * Checks the literals of a helper call (`{{if x "btn"}}`, `(concat "box " y)`); a bare `{{"btn"}}` counts too.
     *
     * @method checkHelper
     * @param {object} node a MustacheStatement or SubExpression
     * @param {boolean} gluedStart
     * @param {boolean} gluedEnd
     */
    checkHelper(node, gluedStart, gluedEnd) {
      const path = node.path;
      if (path.type === 'StringLiteral') {
        this.checkText(path, path.value, gluedStart, gluedEnd);
        return;
      }
      const helper = path.type === 'PathExpression' ? path.original : null;
      if (!VALUE_HELPERS.has(helper)) return;
      if (helper === 'concat') {
        this.checkParts(
          node.params,
          gluedStart,
          gluedEnd,
          (part) => part.type === 'StringLiteral' && part.value,
        );
        return;
      }
      // if/unless: the condition is not part of the value; or/and: every param can be.
      const params =
        helper === 'if' || helper === 'unless'
          ? node.params.slice(1)
          : node.params;
      for (const param of params) this.checkValue(param, gluedStart, gluedEnd);
    }

    /**
     * Checks consecutive parts (of `"a {{b}}"` or `(concat "a " b)`), passing on which edges touch a neighbour.
     *
     * @method checkParts
     * @param {Array<object>} parts
     * @param {boolean} gluedStart
     * @param {boolean} gluedEnd
     * @param {function(object): (string|false)} textOf the literal text of a part, or false when it is dynamic
     */
    checkParts(parts, gluedStart, gluedEnd, textOf) {
      // A neighbour glues on unless it is literal text with whitespace at the shared edge.
      const gluesBefore = (neighbour) => {
        const text = textOf(neighbour);
        return !text || !/\s$/.test(text);
      };
      const gluesAfter = (neighbour) => {
        const text = textOf(neighbour);
        return !text || !/^\s/.test(text);
      };
      parts.forEach((part, i) => {
        const start = i === 0 ? gluedStart : gluesBefore(parts[i - 1]);
        const end =
          i === parts.length - 1 ? gluedEnd : gluesAfter(parts[i + 1]);
        this.checkValue(part, start, end);
      });
    }

    /**
     * Logs each listed class in a whitespace-separated class string.
     *
     * @method checkText
     * @param {object} node the node to report on
     * @param {string} text
     * @param {boolean} gluedStart the first token may be the end of a longer, dynamic class name
     * @param {boolean} gluedEnd the last token may be the start of one
     */
    checkText(node, text, gluedStart, gluedEnd) {
      const tokens = text.split(/\s+/);
      if (gluedStart && !/^\s/.test(text)) tokens.shift();
      if (gluedEnd && !/\s$/.test(text)) tokens.pop();
      for (const token of tokens) {
        if (iconFontClasses.some((pattern) => pattern.test(token))) {
          this.log({
            message: `\`${token}\` is an icon font class: draw the icon with <AppUi::Icon @name="..." /> instead.`,
            node,
            source: this.sourceForNode(node),
            severity: 2,
          });
          continue;
        }
        const entry = CLASSES.get(token);
        if (!entry) continue;
        this.log({
          message:
            `\`${token}\` is a deprecated compatibility class (app/styles/legacy/${entry.file}): ` +
            'reuse a component instead (docs/ui/design-system.md section 17).',
          node,
          source: this.sourceForNode(node),
          // The stricter of the list's severity and the rule's configured one.
          severity: Math.max(entry.severity, this.severity),
        });
      }
    }
  }

  return NoCompatClasses;
}

export default createRule(compatClasses);
