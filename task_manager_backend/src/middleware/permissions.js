import { hasPermission } from '../config/roles.js';

export const requirePermission = (permission) => {
    return (req, res, next) => {
        if (!req.user || !hasPermission(req.user.role, permission)) {
            return res.status(403).json({ error: 'Forbidden: Insufficient permissions for this action' });
        }
        next();
    };
};
