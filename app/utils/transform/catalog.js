/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import groups from 'prometheus/utils/transform/functions/index';

/**
 * The catalog version new expressions are written against, the same as Gaia's
 * `TransformCatalog::VERSION` (Transform D-007).
 *
 * @property CATALOG_VERSION
 * @type {Number}
 */
export const CATALOG_VERSION = 1;

/**
 * The catalog versions this library can evaluate.
 *
 * @property KNOWN_VERSIONS
 * @type {Number[]}
 */
export const KNOWN_VERSIONS = Object.freeze([1]);

/**
 * The versioned function catalog (Transform doc §4, §7; Transform D-005): every
 * function of the given groups, each group `{ name, definitions }`. The groups
 * the editor previews with are `functions/index.js`'s.
 *
 * @class TransformCatalog
 * @constructor
 * @param {Object[]} functionGroups
 */
export class TransformCatalog {
  constructor(functionGroups) {
    this.functions = new Map();
    this.groups = new Map();
    for (let group of functionGroups) {
      this.add(group);
    }
    Object.freeze(this);
  }

  /**
   * @method knows
   * @param {Number} version
   * @return {Boolean} Whether this library can evaluate expressions written against the version
   */
  knows(version) {
    return KNOWN_VERSIONS.includes(version);
  }

  /**
   * @method get
   * @param {String} name
   * @return {FunctionDefinition|null}
   */
  get(name) {
    return this.functions.get(name) ?? null;
  }

  /**
   * The catalog as Gaia's catalog files write it, by group name.
   *
   * @method describe
   * @return {Object}
   */
  describe() {
    let described = {};
    for (let name of [...this.groups.keys()].sort()) {
      described[name] = {
        group: name,
        functions: this.groups
          .get(name)
          .map((definition) => definition.describe()),
      };
    }

    return described;
  }

  add(group) {
    let { name } = group;
    if (
      this.groups.has(name) ||
      !/^[a-z][a-z0-9-]*$/.test(name) ||
      name === 'core'
    ) {
      throw new Error(
        `Transform function group "${name}" is invalid or defined twice`,
      );
    }
    this.groups.set(name, []);
    for (let definition of group.definitions) {
      if (this.functions.has(definition.name)) {
        throw new Error(
          `Transform function "${definition.name}" is defined twice`,
        );
      }
      this.functions.set(definition.name, definition);
      this.groups.get(name).push(definition);
    }
  }
}

/**
 * The catalog of every group in `functions/index.js`.
 *
 * @property catalog
 * @type {TransformCatalog}
 */
export const catalog = new TransformCatalog(groups);
