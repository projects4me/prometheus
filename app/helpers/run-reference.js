/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { helper } from '@ember/component/helper';
import { runReference } from 'prometheus/utils/workflow/run-facts';

/**
 * The reference a workflow run is named by: the first 8 characters of its id
 *
 * @class RunReference
 * @namespace Prometheus.Helpers
 */
export default helper(function runReferenceHelper([id]) {
    return runReference(id);
});
