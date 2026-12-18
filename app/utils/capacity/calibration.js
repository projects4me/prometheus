/*
 * Projects4Me Copyright (c) 2017. Licensing : http://legal.projects4.me/LICENSE.txt. Do not remove this line
 */

/**
 * Whether Gaia is still working on a calibration.
 *
 * @method isPending
 * @param {String} status
 * @return {Boolean}
 * @public
 */
export function isPending(status) {
    return status === 'queued' || status === 'running';
}

/**
 * Reads the result of a done calibration into what the Limits page draws. Anything unreadable gives no lanes.
 *
 * @method readBaseline
 * @param {String|Object} raw the result attribute of the capacitycalibration
 * @return {Object} { lanes: [{ lane, workers, workerSecondsPerHour, overheadP50, overheadP95 }], dbWritesPerHour, measuredAt }
 * @public
 */
export function readBaseline(raw) {
    let result = raw;

    if (typeof raw === 'string') {
        try {
            result = JSON.parse(raw);
        } catch {
            result = null;
        }
    }

    result = result && typeof result === 'object' ? result : {};

    let lanes = Object.entries(result.lanes ?? {}).map(([lane, data]) => ({
        lane,
        workers: data?.workers ?? null,
        workerSecondsPerHour: data?.workerSecondsPerHour ?? null,
        overheadP50: data?.jobOverheadMs?.p50 ?? null,
        overheadP95: data?.jobOverheadMs?.p95 ?? null
    }));

    return {
        lanes,
        dbWritesPerHour: result.dbWritesPerHour ?? null,
        measuredAt: result.measuredAt ?? null
    };
}
