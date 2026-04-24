export const ROLES = {
    ADMIN: 'admin',
    MEMBER: 'member'
};

export const PERMISSIONS = {
    CREATE_USER: 'create:user',
    CREATE_TASK: 'create:task',
    READ_TASK: 'read:task',
    UPDATE_TASK: 'update:task',
    DELETE_TASK: 'delete:task'
};

export const SCOPES = {
    ANY: 'any',
    OWN: 'own'
};

export const ROLE_PERMISSIONS = {
    [ROLES.ADMIN]: {
        [PERMISSIONS.CREATE_USER]: [SCOPES.ANY],
        [PERMISSIONS.CREATE_TASK]: [SCOPES.ANY],
        [PERMISSIONS.READ_TASK]: [SCOPES.ANY],
        [PERMISSIONS.UPDATE_TASK]: [SCOPES.ANY],
        [PERMISSIONS.DELETE_TASK]: [SCOPES.ANY]
    },
    [ROLES.MEMBER]: {
        [PERMISSIONS.CREATE_TASK]: [SCOPES.OWN],
        [PERMISSIONS.READ_TASK]: [SCOPES.OWN],
        [PERMISSIONS.UPDATE_TASK]: [SCOPES.OWN],
        [PERMISSIONS.DELETE_TASK]: [SCOPES.OWN]
    }
};

export const hasPermission = (role, permission) => {
    return !!ROLE_PERMISSIONS[role]?.[permission];
};

export const getPermissionScope = (role, permission) => {
    const scopes = ROLE_PERMISSIONS[role]?.[permission];
    if (!scopes) return null;
    return scopes.includes(SCOPES.ANY) ? SCOPES.ANY : SCOPES.OWN;
};
