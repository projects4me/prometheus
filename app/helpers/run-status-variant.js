/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import { helper } from '@ember/component/helper';
import { STATUS_VARIANTS } from 'prometheus/utils/workflow/run-timeline';

/**
 * The AppUi::Tag variant of a workflow run status
 *
 * @class RunStatusVariant
 * @namespace Prometheus.Helpers
 */
export default helper(function runStatusVariant([status]) {
    return STATUS_VARIANTS[status] ?? 'default';
});
