export const insertAuditLog = async (client, organizationId, taskId, userId, action, details) => {
    // We execute this query using the passed transaction 'client' to ensure
    // the audit log is committed OR rolled back along with the parent operation.
    const query = `
        INSERT INTO task_logs (organization_id, task_id, user_id, action, details)
        VALUES ($1, $2, $3, $4, $5)
    `;
    const values = [organizationId, taskId, userId, action, JSON.stringify(details || {})];
    
    await client.query(query, values);
};
