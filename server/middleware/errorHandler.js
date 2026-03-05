import { ApiResponse } from '../utils/apiResponse.js';

const errorHandler = (err, req, res, next) => {
    console.error('❌ Error:', err.message);

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const errors = Object.values(err.errors).map((e) => e.message);
        return ApiResponse.error(res, 'Validation failed', 400, errors);
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        return ApiResponse.error(res, `Duplicate value for '${field}'`, 400);
    }

    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        return ApiResponse.error(res, `Invalid ${err.path}: ${err.value}`, 400);
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        return ApiResponse.error(res, 'Invalid token', 401);
    }

    if (err.name === 'TokenExpiredError') {
        return ApiResponse.error(res, 'Token expired', 401);
    }

    // Multer file too large
    if (err.code === 'LIMIT_FILE_SIZE') {
        return ApiResponse.error(res, 'File too large', 400);
    }

    // Default
    const statusCode = err.statusCode || 500;
    const message = process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message;
    return ApiResponse.error(res, message, statusCode);
};

export default errorHandler;
