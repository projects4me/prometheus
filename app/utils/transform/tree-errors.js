/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { CATALOG_VERSION } from 'prometheus/utils/transform/catalog';
import { TransformError } from 'prometheus/utils/transform/errors';
import {
  NODE_FORMS,
  argumentPath,
  errorPath,
  readNode,
} from 'prometheus/utils/transform/tree-edit';
import validate from 'prometheus/utils/transform/validate';

/**
 * The editor's own checks, which the language accepts or reports less plainly.
 *
 * @property LOCAL_CODES
 * @type {Object}
 */
export const LOCAL_CODES = Object.freeze({
  REQUIRED: 'required',
  UNKNOWN_FIELD: 'unknownField',
});

/**
 * The problems of an expression tree, for the expression editor, each at the
 * JSON path of the node it is on:
 * - `validate`'s first error (Transform D-003), `{ path, message }`;
 * - the editor's own checks, `{ path, code }`: a field with no path
 *   (`required`), a field not in the field list when one is given (`unknownField`).
 *
 * @method treeErrors
 * @param {*} tree
 * @param {Object} options `{ catalog, fields }`; `fields` the field paths offered
 * @return {Object} `{ problems, nodePaths, valid }`; `nodePaths` the error paths of the editable nodes
 */
export default function treeErrors(tree, { catalog, fields = [] } = {}) {
  let problems = [];
  let nodePaths = new Set();
  let known = new Set(fields);
  walk(tree, '', (node, path) => {
    nodePaths.add(path);
    let read = readNode(node);
    if (read.form !== NODE_FORMS.FIELD) {
      return;
    }
    if (typeof read.path !== 'string' || read.path === '') {
      problems.push({ path, code: LOCAL_CODES.REQUIRED });
    } else if (known.size && !known.has(read.path)) {
      problems.push({ path, code: LOCAL_CODES.UNKNOWN_FIELD });
    }
  });
  let local = new Set(problems.map(({ path }) => path));
  try {
    validate(tree, CATALOG_VERSION, catalog ? { catalog } : {});
  } catch (error) {
    if (!(error instanceof TransformError)) {
      throw error;
    }
    // An empty or unknown field already has the plainer local message
    if (!local.has(error.path)) {
      problems.push({ path: error.path, message: error.message });
    }
  }

  return { problems, nodePaths, valid: problems.length === 0 };
}

function walk(node, base, visit) {
  let path = errorPath(base, node);
  visit(node, path);
  let read = readNode(node);
  let children = {
    [NODE_FORMS.CALL]: read.args,
    [NODE_FORMS.LIST]: read.items,
    [NODE_FORMS.OBJECT]: read.entries,
  }[read.form];
  if (Array.isArray(children)) {
    children.forEach((child, index) =>
      walk(child, argumentPath(path, index), visit),
    );
  } else if (children) {
    for (let key of Object.keys(children)) {
      walk(children[key], argumentPath(path, key), visit);
    }
  }
}
