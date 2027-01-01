/**
 * Gaia's read-only issue priority catalog: the id is the key, the list comes in sort order
 */
export const PRIORITIES = [
    { id: 'blocker', label: 'Blocker', sortOrder: 1 },
    { id: 'critical', label: 'Critical', sortOrder: 2 },
    { id: 'high', label: 'High', sortOrder: 3 },
    { id: 'medium', label: 'Medium', sortOrder: 4 },
    { id: 'low', label: 'Low', sortOrder: 5 }
];

export function register(server) {
    server.get('/issuepriority', (schema) => {
        if (!schema.issuepriorities.all().length) {
            PRIORITIES.forEach(priority => schema.issuepriorities.create(priority));
        }
        return schema.issuepriorities.all().sort((a, b) => a.sortOrder - b.sortOrder);
    });
}
