import { verifyAccessToken } from '../utils/jwt.utils.js';
import User from '../models/User.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

export const protect = async (req, res, next) => {
    try {
        let token;

        // Check Authorization header
        if (req.headers.authorization?.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }
        // Check cookies
        else if (req.cookies?.accessToken) {
            token = req.cookies.accessToken;
        }

        if (!token) {
            return ApiResponse.error(res, 'Not authorized — no token provided', 401);
        }

        const decoded = verifyAccessToken(token);
        const user = await User.findById(decoded.id);

        if (!user || !user.isActive) {
            return ApiResponse.error(res, 'User not found or deactivated', 401);
        }

        req.user = user;
        next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return ApiResponse.error(res, 'Token expired', 401);
        }
        return ApiResponse.error(res, 'Not authorized — invalid token', 401);
    }
};
