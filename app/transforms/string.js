/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { StringTransform as EmberDataStringTransform } from '@ember-data/serializer/transform';

/**
 * String transform that preserves falsy non-null values such as numeric `0` (Gaia sends
 * permission `allowed: 0` as an integer, which ember-data's built-in StringTransform turns
 * into `null`).
 *
 * @class StringTransform
 * @namespace Prometheus.Transforms
 * @extends EmberDataStringTransform
 */
export default class StringTransform extends EmberDataStringTransform {
    /**
     * Converts any non-null/undefined value (including `0`) to a string.
     *
     * @method deserialize
     * @param {*} serialized
     * @return {String|null}
     */
    deserialize(serialized) {
        return serialized === null || serialized === undefined ? null : String(serialized);
    }

    /**
     * Converts any non-null/undefined value (including `0`) to a string.
     *
     * @method serialize
     * @param {*} deserialized
     * @return {String|null}
     */
    serialize(deserialized) {
        return deserialized === null || deserialized === undefined ? null : String(deserialized);
    }
}
