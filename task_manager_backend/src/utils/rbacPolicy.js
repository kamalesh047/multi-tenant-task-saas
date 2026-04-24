import { getPermissionScope, SCOPES } from '../config/roles.js';

/**
 * Returns SQL fragments to append to WHERE clauses securely based on Role scope
 * @returns { clause: string, values: any[] }
 */
export const getTaskScopeSql = (role, permission, userId, startParamIndex = 1) => {
    const scope = getPermissionScope(role, permission);
    
    if (scope === SCOPES.OWN) {
        return {
            clause: ` AND created_by = $${startParamIndex}`,
            values: [userId]
        };
    }
    
    return {
        clause: '',
        values: []
    };
};
