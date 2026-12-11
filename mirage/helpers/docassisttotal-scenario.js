/**
 * Seeds the AI usage view: four docs with rows over several days and both run kinds, plus a doc with no
 * rows. optedOutNow is the same on every row of a doc, optOuts sit on proactive rows only.
 *
 * @param {Object} server
 * @param {String} projectId
 */
export function seedDocassisttotals(server, projectId = '1') {
    const days = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-05'];
    const docs = [
        { docId: '1', optedOutNow: 0 },
        { docId: '2', optedOutNow: 1 },
        { docId: '3', optedOutNow: 0 },
        { docId: '4', optedOutNow: 1 }
        // doc 5 has no rows
    ];
    docs.forEach(({ docId, optedOutNow }, d) => {
        days.forEach((day, i) => {
            if ((d + i) % 3 === 2) {
                return;
            }
            server.create('docassisttotal', {
                projectId, docId, day, runKind: 'asked', optedOutNow,
                runs: 2 + i, rejectedRuns: i % 2, inputTokens: 1000 * (i + 1), outputTokens: 300 * (i + 1),
                costUsd: 0.01 * (i + 1), accepted: 1 + d, edited: i % 2, rejected: d % 2, expired: 0, optOuts: 0
            });
            server.create('docassisttotal', {
                projectId, docId, day, runKind: 'proactive', optedOutNow,
                runs: 1 + d, rejectedRuns: 0, inputTokens: 500 * (d + 1), outputTokens: 100 * (d + 1),
                costUsd: 0.005 * (d + 1), accepted: i % 2, edited: 0, rejected: 1, expired: d % 2,
                optOuts: optedOutNow && i === 0 ? 1 : 0
            });
        });
    });
}
