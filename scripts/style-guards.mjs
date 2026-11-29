// The Phase 4 style guards (aprom-5112), used by scripts/check-styles.mjs. No dependencies.
// Each guard counts its hits per file; a checked-in record (scripts/style-guards.json) holds today's counts, and a
// file's count may only go down. Rules: docs/ci/lint.md, section "Phase 4 guards"; docs/ui/scss-architecture.md §8.

/** Class names that may not appear as selectors (docs/ui/scss-architecture.md §3). */
export const GENERIC_CLASSES = [
  'active',
  'selected',
  'open',
  'side',
  'empty',
  'opt',
  'main',
  'search',
  'header',
];

/** The guards, with the layers each one skips. Keys are the sections of the record. */
export const GUARDS = {
  important: {
    label: '!important',
    // Outside vendor/ and legacy/ the layer check already fails every !important, so the ratchet counts only these.
    only: ['vendor', 'legacy'],
  },
  genericClasses: {
    label: 'bare generic class selector(s)',
    // vendor/ styles the library's own class names, which we can't rename.
    skip: ['vendor'],
    hint: 'use the root__part, root--variant or is-* state forms (scss-architecture §3)',
  },
  stackedVariants: {
    label: 'stacked variant selector(s)',
    skip: ['vendor'],
    hint: 'a variant is root--variant on the root, never two classes that must meet (scss-architecture §3)',
  },
  zIndex: {
    label: 'raw z-index value(s)',
    skip: ['settings', 'vendor'],
    hint: 'use a --p4m-z-* token',
  },
  borderRadius: {
    label: 'raw border-radius value(s)',
    skip: ['settings', 'vendor'],
    hint: 'use a --p4m-radius-* token',
  },
};

const GENERIC = new Set(GENERIC_CLASSES);
const CSS_WIDE = ['inherit', 'initial', 'unset', 'revert', 'revert-layer'];
const Z_ALLOWED = new Set(['auto', ...CSS_WIDE]);
const RADIUS_ALLOWED = new Set(['0', '50%', ...CSS_WIDE]);
const TOKEN = /var\(\s*--p4m-[\w-]+\s*\)/g;
// The lookbehind skips Sass variables and mixin arguments ($z-index: 5).
const DECLARATION = /(?<![\w$-])(-?[\w-]+)\s*:\s*([^;{}]*)(?=[;}])/g;
const RADIUS_PROPERTY = /^(-(webkit|moz)-)?border(-[a-z]+)*-radius$/;

/** Blanks strings and #{} interpolation, keeping offsets, so braces and dots inside them are not seen. */
function blankStringsAndInterpolation(code) {
  const blank = (m) => m.replace(/[^\n]/g, ' ');
  return code
    .replace(/(["'])(?:\\.|(?!\1)[^\n])*\1/g, blank)
    .replace(/#\{[^}]*\}/g, blank);
}

/** True when a value is only tokens and allowed keywords. */
function usesTokensOnly(value, allowed) {
  const rest = value
    .replace(TOKEN, ' ')
    .replace(/!\s*important/gi, ' ')
    .split(/[\s/]+/)
    .filter(Boolean);
  return rest.every((word) => allowed.has(word.toLowerCase()));
}

/** Yields { text, index } for each selector (the prelude of a block that isn't an at-rule or nested property). */
function* selectors(code) {
  for (const m of code.matchAll(/([^{};]*)\{/g)) {
    const text = m[1].trim();
    if (!text || text.startsWith('@') || text.endsWith(':')) continue;
    yield { text, index: m.index + m[1].indexOf(text) };
  }
}

/**
 * Counts the guard hits in one file. `code` has its comments stripped (line numbers kept).
 * Returns { guardKey: [line, …] } with one line entry per hit, for the guards that apply to `layer`.
 */
export function findGuardHits(layer, code) {
  const applies = (key) => {
    const { only, skip } = GUARDS[key];
    if (only) return only.includes(layer);
    return !skip.includes(layer);
  };
  const lineOf = (index) => code.slice(0, index).split(/\r?\n/).length;
  const hits = {};
  for (const key of Object.keys(GUARDS)) if (applies(key)) hits[key] = [];

  const plain = blankStringsAndInterpolation(code);
  if (hits.important) {
    for (const m of plain.matchAll(/!\s*important/gi))
      hits.important.push(lineOf(m.index));
  }
  if (hits.genericClasses || hits.stackedVariants) {
    for (const { text, index } of selectors(plain)) {
      if (hits.genericClasses) {
        for (const m of text.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g))
          if (GENERIC.has(m[1]))
            hits.genericClasses.push(lineOf(index + m.index));
      }
      if (hits.stackedVariants) {
        for (const m of text.matchAll(/(?:\.-?[_a-zA-Z][\w-]*){2,}/g)) {
          const names = m[0].split('.').filter(Boolean);
          // .box.box-primary is stacked; .app-ui-box.app-ui-box--primary is the BEM variant on its root.
          const stacked = names.some((a) =>
            names.some((b) => b.startsWith(a + '-') && !b.startsWith(a + '--')),
          );
          if (stacked) hits.stackedVariants.push(lineOf(index + m.index));
        }
      }
    }
  }

  if (hits.zIndex || hits.borderRadius) {
    for (const m of plain.matchAll(DECLARATION)) {
      const property = m[1].toLowerCase();
      if (hits.zIndex && property === 'z-index') {
        if (!usesTokensOnly(m[2], Z_ALLOWED)) hits.zIndex.push(lineOf(m.index));
      } else if (hits.borderRadius && RADIUS_PROPERTY.test(property)) {
        if (!usesTokensOnly(m[2], RADIUS_ALLOWED))
          hits.borderRadius.push(lineOf(m.index));
      }
    }
  }
  return hits;
}

/**
 * Compares the hits of every file ({ rel: { guardKey: [lines] } }) with the record ({ guardKey: { rel: count } }).
 * Returns { problems, record }: record holds the counts the file should hold now (lower where a file shrank, and a new
 * vendor/ file's !important count, the only place a first one may appear).
 */
export function compareGuards(hitsByFile, recorded = {}) {
  const problems = [];
  const record = {};
  for (const key of Object.keys(GUARDS)) {
    const { label, hint } = GUARDS[key];
    const allowed = recorded[key] || {};
    const section = {};
    for (const [rel, all] of Object.entries(hitsByFile)) {
      const lines = all[key];
      if (!lines || !lines.length) continue;
      const n = lines.length;
      const newVendorFile =
        key === 'important' && rel.startsWith('vendor/') && !(rel in allowed);
      const max = newVendorFile ? n : allowed[rel] || 0;
      if (n > max) {
        const at = [...new Set(lines)].join(', ');
        const was = max ? `the record allows ${max}` : 'the record allows none';
        problems.push(
          `${rel}: ${n} ${label} (line ${at}), ${was}${hint ? `; ${hint}` : ''}`,
        );
      }
      section[rel] = Math.min(n, max);
    }
    record[key] = sortKeys(section);
  }
  return { problems, record };
}

function sortKeys(object) {
  return Object.fromEntries(
    Object.entries(object).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  );
}
