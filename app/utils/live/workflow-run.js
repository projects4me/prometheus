/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Helpers for workflow.run.finished events: which record the run was about and how it ended.
 */

/**
 * The run status Gaia sends when a run failed
 *
 * @property RUN_FAILED
 * @type String
 * @public
 */
export const RUN_FAILED = 'failed';

/**
 * The run a workflow.run.finished envelope is about: its workflow, status and record. Gaia sends the record's
 * type and id in `meta`; when they are missing, the run is read by id.
 *
 * @method resolveFinishedRun
 * @param {Object} store Ember Data store
 * @param {Object} envelope Domain-event envelope
 * @returns {Promise<Object|null>} `{ id, workflowId, status, test, entityType, entityId }`, null without a run id
 * @public
 */
export async function resolveFinishedRun(store, envelope) {
    let id = envelope?.resource?.id;
    if (!id) {
        return null;
    }
    let meta = envelope.meta || {};
    if (meta.entityType && meta.entityId) {
        return {
            id: String(id),
            workflowId: meta.workflowId ? String(meta.workflowId) : null,
            status: meta.status || null,
            test: Boolean(meta.test),
            entityType: meta.entityType,
            entityId: String(meta.entityId),
        };
    }
    let run = await store.findRecord('workflowrun', String(id));
    return {
        id: String(id),
        workflowId: run.workflowId ? String(run.workflowId) : null,
        status: run.status || meta.status || null,
        test: Boolean(run.test),
        entityType: run.entityType || null,
        entityId: run.entityId ? String(run.entityId) : null,
    };
}

/**
 * Whether the run was about the given issue
 *
 * @method isRunOnIssue
 * @param {Object|null} run As returned by resolveFinishedRun
 * @param {Object} issue The open issue record
 * @returns {Boolean}
 * @public
 */
export function isRunOnIssue(run, issue) {
    return Boolean(
        run && issue && run.entityId
        && String(run.entityType || '').toLowerCase() === 'issue'
        && String(run.entityId) === String(issue.id)
    );
}
