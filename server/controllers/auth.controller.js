import User from '../models/User.model.js';
import AuditLog from '../models/AuditLog.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import {
    generateAccessToken,
    generateRefreshToken,
    verifyRefreshToken,
} from '../utils/jwt.utils.js';

// @desc    Login user
// @route   POST /api/v1/auth/login
export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return ApiResponse.error(res, 'Email and password are required', 400);
        }

        const user = await User.findOne({ email, isActive: true }).select('+password');
        if (!user) {
            return ApiResponse.error(res, 'Invalid email or password', 401);
        }

        const isMatch = await user.comparePassword(password);
        if (!isMatch) {
            return ApiResponse.error(res, 'Invalid email or password', 401);
        }

        const accessToken = generateAccessToken(user._id);
        const refreshToken = generateRefreshToken(user._id);

        // Store refresh token
        user.refreshToken = refreshToken;
        user.lastLogin = new Date();
        await user.save({ validateBeforeSave: false });

        // Audit log
        await AuditLog.create({
            action: 'login',
            performedBy: user._id,
            ipAddress: req.ip,
            userAgent: req.get('User-Agent'),
        });

        // Set cookie
        res.cookie('accessToken', accessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 15 * 60 * 1000, // 15 min
        });

        return ApiResponse.success(res, {
            accessToken,
            refreshToken,
            user: user.toJSON(),
        }, 'Login successful');
    } catch (error) {
        next(error);
    }
};

// @desc    Register user (admin creates users)
// @route   POST /api/v1/auth/register
export const register = async (req, res, next) => {
    try {
        const { name, email, password, role, department, rollNumber, employeeId, phone } = req.body;

        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return ApiResponse.error(res, 'Email already registered', 400);
        }

        const user = await User.create({
            name, email, password, role, department, rollNumber, employeeId, phone,
        });

        // Audit log
        if (req.user) {
            await AuditLog.create({
                action: 'user_created',
                performedBy: req.user._id,
                targetUser: user._id,
                details: { role, department },
                ipAddress: req.ip,
            });
        }

        const accessToken = generateAccessToken(user._id);
        const refreshToken = generateRefreshToken(user._id);

        user.refreshToken = refreshToken;
        await user.save({ validateBeforeSave: false });

        return ApiResponse.created(res, {
            accessToken,
            refreshToken,
            user: user.toJSON(),
        }, 'User registered successfully');
    } catch (error) {
        next(error);
    }
};

// @desc    Refresh token
// @route   POST /api/v1/auth/refresh
export const refreshTokenHandler = async (req, res, next) => {
    try {
        const { refreshToken } = req.body;
        if (!refreshToken) {
            return ApiResponse.error(res, 'Refresh token required', 400);
        }

        const decoded = verifyRefreshToken(refreshToken);
        const user = await User.findById(decoded.id).select('+refreshToken');

        if (!user || user.refreshToken !== refreshToken) {
            return ApiResponse.error(res, 'Invalid refresh token', 401);
        }

        const newAccessToken = generateAccessToken(user._id);
        const newRefreshToken = generateRefreshToken(user._id);

        user.refreshToken = newRefreshToken;
        await user.save({ validateBeforeSave: false });

        res.cookie('accessToken', newAccessToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 15 * 60 * 1000,
        });

        return ApiResponse.success(res, {
            accessToken: newAccessToken,
            refreshToken: newRefreshToken,
        });
    } catch (error) {
        return ApiResponse.error(res, 'Invalid or expired refresh token', 401);
    }
};

// @desc    Get current user
// @route   GET /api/v1/auth/me
export const getMe = async (req, res) => {
    const user = await User.findById(req.user._id).populate('department', 'name code');
    return ApiResponse.success(res, user);
};

// @desc    Logout
// @route   POST /api/v1/auth/logout
export const logout = async (req, res, next) => {
    try {
        await User.findByIdAndUpdate(req.user._id, { refreshToken: null });

        await AuditLog.create({
            action: 'logout',
            performedBy: req.user._id,
            ipAddress: req.ip,
        });

        res.clearCookie('accessToken');
        return ApiResponse.success(res, null, 'Logged out successfully');
    } catch (error) {
        next(error);
    }
};
