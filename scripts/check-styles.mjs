#!/usr/bin/env node
// Checks the stylesheet layer rules (aprom-4999 phase 3b). No dependencies. Run it with `npm run lint:styles`.
// Rules: docs/ci/lint.md, section "Stylesheet layers".
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const LAYERS = [
  'settings',
  'base',
  'vendor',
  'legacy',
  'layout',
  'components',
  'modules',
  'pages',
  'utilities',
];
// Import order in app.scss (the Sass load order, not the cascade order).
const IMPORT_BLOCKS = [
  'vendor',
  'base',
  'layout',
  'legacy',
  'components',
  'modules',
  'pages',
  'utilities',
];

// A declaration ends in ; or }. Selectors end in { or , so they never match.
const DECLARATION = /([\w-]+)\s*:\s*([^;{}]*)(?=[;}])/g;
const HEX = /#[0-9a-fA-F]{3,8}\b/;
const STYLE_FILE = /\.(scss|css)$/;

/** Replaces comments with blanks, keeping line numbers. */
export function stripComments(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '))
    .replace(
      /(^|[^:(])\/\/[^\n]*/g,
      (m, p) => p + ' '.repeat(m.length - p.length),
    );
}

function listFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(path));
    else out.push(path);
  }
  return out;
}

function lineCount(text) {
  if (text === '') return 0;
  return text.replace(/\r?\n$/, '').split(/\r?\n/).length;
}

/** The app.scss rule: only the layer order, the layer index imports and the custom import. */
export function checkAppScss(text) {
  const problems = [];
  const lines = stripComments(text).split(/\r?\n/);
  let open = null;
  const seenOrder = [];
  lines.forEach((raw, i) => {
    const line = raw.trim();
    if (!line) return;
    const at = (msg) => problems.push(`app.scss:${i + 1}: ${msg}`);
    let m;
    if (line === "@use 'sass:meta';") return;
    if ((m = line.match(/^@layer\s+([\w\s,-]+);$/))) {
      const names = m[1].split(',').map((s) => s.trim());
      if (names.join() !== LAYERS.join())
        at(`the layer order must be "${LAYERS.join(', ')}"`);
      return;
    }
    if ((m = line.match(/^@layer\s+([\w-]+)\s*\{$/))) {
      if (open) at('layer blocks cannot nest');
      open = m[1];
      seenOrder.push(open);
      return;
    }
    if (line === '}') {
      if (!open) at('unexpected "}"');
      open = null;
      return;
    }
    if (line.match(/^@import url\(https?:\/\/[^)]*\);$/) && !open) return;
    if ((m = line.match(/^@import '([\w-]+)\/index';$/))) {
      if (open && m[1] !== open)
        at(`"${m[1]}/index" is imported inside @layer ${open}`);
      if (!open && m[1] !== 'settings')
        at(`"${m[1]}/index" must be imported inside @layer ${m[1]}`);
      if (!LAYERS.includes(m[1])) at(`"${m[1]}" is not a layer folder`);
      return;
    }
    if (line === "@import 'custom.scss';" && !open) return;
    at(
      `only the layer order, the layer index imports and the custom import are allowed, found: ${line}`,
    );
  });
  if (open) problems.push('app.scss: a @layer block is not closed');
  if (seenOrder.join() !== IMPORT_BLOCKS.join()) {
    problems.push(
      `app.scss: the layer blocks must be in the order ${IMPORT_BLOCKS.join(', ')}`,
    );
  }
  return problems;
}

/**
 * Checks the styles under `<root>/app/styles` against the legacy record at `recordPath`.
 * Returns { problems, record } where record is the legacy line counts the file should hold (shrinking is allowed).
 */
export function checkStyles(root, recordPath) {
  const stylesDir = join(root, 'app', 'styles');
  const problems = [];
  const legacyNow = {};

  for (const file of listFiles(stylesDir).sort()) {
    if (!STYLE_FILE.test(file)) continue;
    const rel = relative(stylesDir, file).split(sep).join('/');
    const parts = rel.split('/');
    const layer = parts.length > 1 ? parts[0] : null;
    const text = readFileSync(file, 'utf8');

    if (!layer) {
      if (rel !== 'app.scss')
        problems.push(
          `${rel}: a style file must be inside a layer folder (${LAYERS.join(', ')})`,
        );
      else problems.push(...checkAppScss(text));
      continue;
    }
    if (!LAYERS.includes(layer)) {
      problems.push(
        `${rel}: "${layer}" is not a layer folder (${LAYERS.join(', ')})`,
      );
      continue;
    }
    if (layer === 'legacy') legacyNow[rel] = lineCount(text);

    const code = stripComments(text);
    const lineOf = (index) => code.slice(0, index).split(/\r?\n/).length;
    code.split(/\r?\n/).forEach((line, i) => {
      if (
        layer !== 'vendor' &&
        layer !== 'legacy' &&
        /!\s*important/i.test(line)
      ) {
        problems.push(
          `${rel}:${i + 1}: !important is only allowed in vendor/ and legacy/`,
        );
      }
    });
    if (layer !== 'settings' && layer !== 'vendor') {
      for (const m of code.matchAll(DECLARATION)) {
        const value = m[2]
          .replace(/url\([^)]*\)/g, '')
          .replace(/(["'])(?:\\.|(?!\1).)*\1/g, '');
        if (HEX.test(value)) {
          problems.push(
            `${rel}:${lineOf(m.index)}: hex colours belong in settings/ (use a variable or a --p4m- token)`,
          );
        }
      }
    }
  }

  const recorded = existsSync(recordPath)
    ? JSON.parse(readFileSync(recordPath, 'utf8'))
    : {};
  const record = {};
  for (const [rel, n] of Object.entries(legacyNow)) {
    if (!(rel in recorded)) {
      problems.push(
        `${rel}: new file in legacy/; legacy only shrinks (Phase 4 deletes it), put it in a layer`,
      );
      continue;
    }
    if (n > recorded[rel])
      problems.push(
        `${rel}: legacy file grew from ${recorded[rel]} to ${n} lines`,
      );
    record[rel] = Math.min(n, recorded[rel]);
  }
  return { problems, record, recorded, legacyNow };
}

/** Runs the check. `update` lowers the record after shrinkage; otherwise a stale record is a problem (lint never writes). */
export function runCheck(root, recordPath, update = false) {
  const { problems, record, recorded } = checkStyles(root, recordPath);
  const stale = JSON.stringify(record) !== JSON.stringify(recorded);
  let message = 'lint:styles: ok';
  if (!problems.length && stale) {
    if (update) {
      writeFileSync(recordPath, JSON.stringify(record, null, 2) + '\n');
      message = 'lint:styles: scripts/legacy-styles.json lowered (commit it).';
    } else {
      problems.push(
        'scripts/legacy-styles.json is stale (legacy files shrank): run `npm run lint:styles -- --update` and commit it',
      );
    }
  }
  return { problems, message };
}

function main() {
  const root = join(fileURLToPath(import.meta.url), '..', '..');
  const recordPath = join(root, 'scripts', 'legacy-styles.json');
  const { problems, message } = runCheck(
    root,
    recordPath,
    process.argv.includes('--update'),
  );
  if (problems.length) {
    console.error(problems.join('\n'));
    console.error(
      `\nlint:styles: ${problems.length} problem(s). See docs/ci/lint.md.`,
    );
    process.exit(1);
  }
  console.log(message);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1])
  main();
