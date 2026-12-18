import { Response } from 'miragejs';

/**
 * The capacity calibrations as Gaia serves them: GET lists (newest first, optionally one status), POST stores a
 * `queued` one that a poll or two turns into `server.calibrationOutcome` (default done) with its result.
 */
export function register(server) {
    let polls = {};

    server.get('/capacitycalibration', (schema, request) => {
        let match = (request.queryParams.query || '').match(/Capacitycalibration\.status : (\w+)/);
        let all = schema.capacitycalibrations.all().models.slice().sort((a, b) => Number(b.id) - Number(a.id));
        let rows = match ? all.filter(row => row.status === match[1]) : all;
        let limit = Number(request.queryParams.limit) || rows.length;

        return schema.capacitycalibrations.find(rows.slice(0, limit).map(row => row.id));
    });

    server.post('/capacitycalibration', (schema) => {
        let run = schema.capacitycalibrations.create({ status: 'queued', result: null, dateCreated: new Date().toISOString() });
        polls[run.id] = 0;
        return run;
    });

    server.get('/capacitycalibration/:id', (schema, request) => {
        let run = schema.capacitycalibrations.find(request.params.id);
        if (!run) {
            return new Response(404, {}, { errors: [{ status: '404', detail: 'Not found' }] });
        }
        polls[run.id] = (polls[run.id] ?? 0) + 1;
        if (polls[run.id] >= 2 && ['queued', 'running'].includes(run.status)) {
            let outcome = server.calibrationOutcome || 'done';
            run.update({
                status: outcome,
                result: outcome === 'done' ? JSON.stringify({ lanes: { default: { workers: 2, workerSecondsPerHour: 7200, jobOverheadMs: { p50: 12, p95: 30 } } }, dbWritesPerHour: 90000, measuredAt: run.dateCreated }) : null
            });
        } else if (run.status === 'queued') {
            run.update({ status: 'running' });
        }
        return run;
    });
}
