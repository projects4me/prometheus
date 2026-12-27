/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

const UNDO_CATEGORY = 'compensation';

/**
 * Lays the steps of a run out as segments: one column of steps, then the branches side by side (one column per
 * token, ordered by the token's first sequence), then the join's column again; the undo steps of a compensating
 * run come last, newest first.
 *
 * @method buildTimeline
 * @param {Array} steps the normalized steps, in sequence order
 * @return {Object} { segments: [{ steps } | { branches: [{ index, steps, absorbedBy }] }], undo: [] }
 * @public
 */
export function buildTimeline(steps) {
    let undo = steps.filter(step => step.category === UNDO_CATEGORY).reverse();
    let forward = steps.filter(step => step.category !== UNDO_CATEGORY);
    let mainToken = forward[0]?.tokenId ?? null;
    let main = forward.filter(step => step.tokenId === mainToken || !step.tokenId);
    let tokens = new Map();
    forward.filter(step => step.tokenId && step.tokenId !== mainToken).forEach(step => {
        if (!tokens.has(step.tokenId)) {
            tokens.set(step.tokenId, []);
        }
        tokens.get(step.tokenId).push(step);
    });

    if (!tokens.size) {
        return { segments: main.length ? [{ steps: main }] : [], undo };
    }

    let first = Math.min(...[...tokens.values()].map(list => list[0].sequence));
    let last = Math.max(...[...tokens.values()].map(list => list.at(-1).sequence));
    let after = main.filter(step => step.sequence > last);
    let join = after.find(step => step.kind === 'join') ?? null;
    let branches = [...tokens.values()]
        .sort((a, b) => a[0].sequence - b[0].sequence)
        .map((list, index) => ({ index: index + 1, steps: list, absorbedBy: join }));
    let before = main.filter(step => step.sequence < first);
    let between = main.filter(step => step.sequence >= first && step.sequence <= last);

    return {
        segments: [
            ...(before.length ? [{ steps: before }] : []),
            { branches },
            ...(between.length || after.length ? [{ steps: [...between, ...after] }] : [])
        ],
        undo
    };
}

/**
 * The statuses of a run that is still moving
 *
 * @property OPEN_STATUSES
 * @type Array
 * @public
 */
export const OPEN_STATUSES = ['queued', 'running', 'waiting', 'compensating'];

/**
 * Whether a run is still moving, so its steps view keeps reloading
 *
 * @method isOpenStatus
 * @param {String} status
 * @return {Boolean}
 * @public
 */
export function isOpenStatus(status) {
    return OPEN_STATUSES.includes(status);
}

export const STATUS_VARIANTS = {
    queued: 'default',
    running: 'primary',
    waiting: 'info',
    compensating: 'warning',
    completed: 'success',
    failed: 'danger',
    cancelled: 'default'
};
