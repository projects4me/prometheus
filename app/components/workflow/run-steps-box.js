/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

import Component from '@glimmer/component';
import { buildTimeline } from 'prometheus/utils/workflow/run-timeline';

const CHILD_LIMIT = 20;

/**
 * The steps of a run as a timeline: branches side by side, the undo steps of a compensating run, the child
 * runs of sub-process steps and the retry from the failed step.
 *
 * @class WorkflowRunStepsBoxComponent
 * @namespace Prometheus.Components
 * @extends Glimmer.Component
 * @param {Array} steps the normalized steps
 * @param {String} status the run status
 * @param {String} error the run error
 * @param {Boolean} test whether the run is a simulation
 * @param {Array} childRuns the child runs of the run
 * @param {Object} retryStep the failed step a retry would start from, none when the run can't be retried
 * @param {Boolean} retrying whether a retry is on its way
 * @param {Function} onRetry
 * @param {Function} onOpenRun called with a child run
 */
export default class WorkflowRunStepsBoxComponent extends Component {
    /**
     * @property timeline
     * @type Object
     */
    get timeline() {
        return buildTimeline(this.args.steps ?? []);
    }

    /**
     * The child runs by the id of the step that started them: failed first, at most 20 each
     *
     * @property childrenByStep
     * @type Object
     */
    get childrenByStep() {
        let result = {};
        (this.args.childRuns ?? []).forEach(run => {
            (result[run.parentStepId] ??= []).push(run);
        });
        Object.keys(result).forEach(key => {
            let runs = result[key].sort((a, b) => Number(b.status === 'failed') - Number(a.status === 'failed'));
            result[key] = { total: runs.length, runs: runs.slice(0, CHILD_LIMIT) };
        });
        return result;
    }
}
