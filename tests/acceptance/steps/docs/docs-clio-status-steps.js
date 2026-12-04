import clioSteps from './docs-clio-steps';

export { given, when, then } from './docs-clio-steps';

export default function (assert) {
    return clioSteps(assert);
}
