import { ApiResponse } from '../utils/apiResponse.js';

// Role hierarchy levels
const ROLE_HIERARCHY = {
    super_admin: 4,
    admin: 3,
    teacher: 2,
    student: 1,
};

/**
 * Restrict route to specific roles
 * @param  {...string} roles - Allowed roles
 */
export const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return ApiResponse.error(res, 'Authentication required', 401);
        }

        if (!roles.includes(req.user.role)) {
            return ApiResponse.error(
                res,
                `Role '${req.user.role}' is not authorized for this action`,
                403
            );
        }

        next();
    };
};

/**
 * Require minimum role level
 * @param {string} minRole - Minimum required role
 */
export const requireMinRole = (minRole) => {
    return (req, res, next) => {
        if (!req.user) {
            return ApiResponse.error(res, 'Authentication required', 401);
        }

        const userLevel = ROLE_HIERARCHY[req.user.role] || 0;
        const requiredLevel = ROLE_HIERARCHY[minRole] || 0;

        if (userLevel < requiredLevel) {
            return ApiResponse.error(res, 'Insufficient permissions', 403);
        }

        next();
    };
};
