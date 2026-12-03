import docSteps from './docs-doc-steps';

export { given, when, then } from './docs-doc-steps';

export default function (assert) {
    return docSteps(assert);
}
