import noCompatClasses from './no-compat-classes.mjs';

/**
 * Projects4Me's own ember-template-lint rules, registered by path in .template-lintrc.js (ESM, because the linter
 * loads plugins with import() in its worker threads). Rule names start with `p4m/`.
 * Tests: lib/template-lint/*.test.mjs (`npm run test:lint-rules`). Docs: docs/ci/lint.md.
 */
export default {
  name: 'p4m',
  rules: {
    'p4m/no-compat-classes': noCompatClasses,
  },
};
