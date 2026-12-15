/*
 * Projects4Me Copyright (c) 2026. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import FunctionDefinition, {
  NULL_PROPAGATE,
} from 'prometheus/utils/transform/function-definition';
import htmlToText from 'prometheus/utils/transform/functions/html-text';
import markdownToText from 'prometheus/utils/transform/functions/markdown-text';

/**
 * The Text group (Transform doc §4), as Gaia's `TextFunctions`: rich text to
 * plain text by the rules of `html-text.js` and `markdown-text.js`; a null
 * argument gives null.
 *
 * @class TextFunctions
 */
export default Object.freeze({
  name: 'text',
  definitions: Object.freeze([
    new FunctionDefinition({
      name: 'stripHtml',
      params: ['string'],
      returns: 'string',
      nullBehaviour: NULL_PROPAGATE,
      weight: 3,
      implementation: (call) => htmlToText(call.value(0)),
    }),
    new FunctionDefinition({
      name: 'markdownToText',
      params: ['string'],
      returns: 'string',
      nullBehaviour: NULL_PROPAGATE,
      weight: 3,
      implementation: (call) => markdownToText(call.value(0)),
    }),
  ]),
});
