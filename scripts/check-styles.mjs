#!/usr/bin/env node
// Checks the stylesheet layer rules (aprom-4999 phase 3b). No dependencies. Run it with `npm run lint:styles`.
// Rules: docs/ci/lint.md, sections "Stylesheet layers" and "Phase 4 guards" (aprom-5112).
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareGuards, findGuardHits } from './style-guards.mjs';

export const LAYERS = [
  'settings',
  'base',
  'vendor',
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

function readJson(path) {
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
}

/**
 * Checks the styles under `<root>/app/styles` against the guard record at `guardsPath`. Returns
 * { problems, guards, guardsRecorded } where guards is what the record should hold (lower where a file shrank).
 */
export function checkStyles(root, guardsPath) {
  const stylesDir = join(root, 'app', 'styles');
  const problems = [];
  const guardHits = {};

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
    if (layer === 'legacy') {
      problems.push(
        `${rel}: legacy/ is gone (aprom-5174); put the style in a layer (${LAYERS.join(', ')})`,
      );
      continue;
    }
    if (!LAYERS.includes(layer)) {
      problems.push(
        `${rel}: "${layer}" is not a layer folder (${LAYERS.join(', ')})`,
      );
      continue;
    }
    const code = stripComments(text);
    guardHits[rel] = findGuardHits(layer, code);
    const lineOf = (index) => code.slice(0, index).split(/\r?\n/).length;
    code.split(/\r?\n/).forEach((line, i) => {
      if (layer !== 'vendor' && /!\s*important/i.test(line)) {
        problems.push(`${rel}:${i + 1}: !important is only allowed in vendor/`);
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

  const guardsRecorded = readJson(guardsPath);
  const { problems: guardProblems, record: guards } = compareGuards(
    guardHits,
    guardsRecorded,
  );
  problems.push(...guardProblems);
  return { problems, guards, guardsRecorded };
}

/** Flattens a record ({ guard: { file: n } }) to { "guard/file": n }. */
function flatten(record, prefix = '') {
  const out = {};
  for (const [key, value] of Object.entries(record ?? {})) {
    if (value !== null && typeof value === 'object')
      Object.assign(out, flatten(value, `${prefix}${key}/`));
    else out[`${prefix}${key}`] = value;
  }
  return out;
}

/** The entries of `want` that are new or higher than in `have` (empty when it only lowers or drops counts). */
function raised(want, have) {
  const had = flatten(have);
  return Object.entries(flatten(want))
    .filter(([key, n]) => !(key in had) || n > had[key])
    .map(([key]) => key);
}

/**
 * Runs the check. A record that can be lowered (counts went down) is a note, not a problem, so parallel PRs that
 * each remove uses don't fail each other; a higher count or a new entry (e.g. a new vendor/ file's !important) is
 * a problem. `update` writes the record (lint never does).
 */
export function runCheck(root, guardsPath, update = false) {
  const { problems, guards, guardsRecorded } = checkStyles(root, guardsPath);
  const stale = JSON.stringify(guards) !== JSON.stringify(guardsRecorded);
  let message = 'lint:styles: ok';
  if (!problems.length && stale) {
    if (update) {
      writeFileSync(guardsPath, JSON.stringify(guards, null, 2) + '\n');
      message = 'lint:styles: style-guards.json updated (commit it).';
    } else {
      const up = raised(guards, guardsRecorded);
      if (up.length)
        problems.push(
          `style-guards.json: new or higher entries to record (${up.join(', ')}): run \`npm run lint:styles -- --update\` and commit it`,
        );
      else
        message =
          'lint:styles: ok. Note: style-guards.json can be lowered: run `npm run lint:styles -- --update` and commit it';
    }
  }
  return { problems, message };
}

function main() {
  const root = join(fileURLToPath(import.meta.url), '..', '..');
  const guardsPath = join(root, 'scripts', 'style-guards.json');
  const { problems, message } = runCheck(
    root,
    guardsPath,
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
