import User from '../models/User.model.js';
import AuditLog from '../models/AuditLog.model.js';
import Attendance from '../models/Attendance.model.js';
import { ApiResponse } from '../utils/apiResponse.js';


// @desc    Get all users (with pagination + filters)
// @route   GET /api/v1/users
export const getUsers = async (req, res, next) => {
    try {
        const {
            page = 1, limit = 20, role, department, search, isActive,
        } = req.query;

        const query = {};
        if (role) query.role = role;
        if (department) query.department = department;
        if (isActive !== undefined) query.isActive = isActive === 'true';
        if (search) {
            query.$or = [
                { name: { $regex: search, $options: 'i' } },
                { email: { $regex: search, $options: 'i' } },
                { rollNumber: { $regex: search, $options: 'i' } },
            ];
        }

        const skip = (Number(page) - 1) * Number(limit);
        const [users, total] = await Promise.all([
            User.find(query)
                .populate('department', 'name code')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit)),
            User.countDocuments(query),
        ]);

        // Attach attendance summary for each user
        const usersWithStats = await Promise.all(
            users.map(async (user) => {
                const stats = await Attendance.aggregate([
                    { $match: { user: user._id } },
                    {
                        $group: {
                            _id: null,
                            total: { $sum: 1 },
                            present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                            absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
                            late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
                        },
                    },
                ]);

                const s = stats[0] || { total: 0, present: 0, absent: 0, late: 0 };
                return {
                    ...user.toJSON(),
                    attendanceStats: {
                        total: s.total,
                        present: s.present,
                        absent: s.absent,
                        late: s.late,
                        percentage: s.total > 0 ? Math.round(((s.present + s.late) / s.total) * 100) : 0,
                    },
                };
            })
        );

        return ApiResponse.paginated(
            res, usersWithStats,
            { total, page: Number(page), pages: Math.ceil(total / Number(limit)), limit: Number(limit) }
        );
    } catch (error) {
        next(error);
    }
};

// @desc    Get single user
// @route   GET /api/v1/users/:id
export const getUser = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id).populate('department', 'name code');
        if (!user) return ApiResponse.error(res, 'User not found', 404);

        // Get attendance stats
        const stats = await Attendance.aggregate([
            { $match: { user: user._id } },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                    absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
                    late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
                },
            },
        ]);

        const s = stats[0] || { total: 0, present: 0, absent: 0, late: 0 };

        return ApiResponse.success(res, {
            ...user.toJSON(),
            attendanceStats: {
                ...s,
                percentage: s.total > 0 ? Math.round(((s.present + s.late) / s.total) * 100) : 0,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Create user
// @route   POST /api/v1/users
export const createUser = async (req, res, next) => {
    try {
        const { name, email, password, role, department, rollNumber, employeeId, phone } = req.body;

        const exists = await User.findOne({ email });
        if (exists) return ApiResponse.error(res, 'Email already registered', 400);

        const user = await User.create({
            name, email, password: password || 'VisionAttend@2026',
            role, department, rollNumber, employeeId, phone,
            avatar: req.file ? `/uploads/avatars/${req.file.filename}` : '',
        });

        await AuditLog.create({
            action: 'user_created',
            performedBy: req.user._id,
            targetUser: user._id,
            details: { role, department, name },
            ipAddress: req.ip,
        });

        return ApiResponse.created(res, user, 'User created successfully');
    } catch (error) {
        next(error);
    }
};

// @desc    Update user
// @route   PUT /api/v1/users/:id
export const updateUser = async (req, res, next) => {
    try {
        const { name, email, role, department, rollNumber, employeeId, phone, isActive } = req.body;
        const updates = {};

        if (name) updates.name = name;
        if (email) updates.email = email;
        if (role) updates.role = role;
        if (department) updates.department = department;
        if (rollNumber !== undefined) updates.rollNumber = rollNumber;
        if (employeeId !== undefined) updates.employeeId = employeeId;
        if (phone !== undefined) updates.phone = phone;
        if (isActive !== undefined) updates.isActive = isActive;
        if (req.file) updates.avatar = `/uploads/avatars/${req.file.filename}`;

        const user = await User.findByIdAndUpdate(req.params.id, updates, {
            new: true, runValidators: true,
        }).populate('department', 'name code');

        if (!user) return ApiResponse.error(res, 'User not found', 404);

        await AuditLog.create({
            action: 'user_updated',
            performedBy: req.user._id,
            targetUser: user._id,
            details: updates,
            ipAddress: req.ip,
        });

        return ApiResponse.success(res, user, 'User updated successfully');
    } catch (error) {
        next(error);
    }
};

// @desc    Delete user (soft)
// @route   DELETE /api/v1/users/:id
export const deleteUser = async (req, res, next) => {
    try {
        const user = await User.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
        if (!user) return ApiResponse.error(res, 'User not found', 404);

        await AuditLog.create({
            action: 'user_deleted',
            performedBy: req.user._id,
            targetUser: user._id,
            ipAddress: req.ip,
        });

        return ApiResponse.success(res, null, 'User deactivated successfully');
    } catch (error) {
        next(error);
    }
};

// @desc    Enroll face for user
// @route   POST /api/v1/users/:id/enroll-face
export const enrollFace = async (req, res, next) => {
    try {
        const user = await User.findById(req.params.id);
        if (!user) return ApiResponse.error(res, 'User not found', 404);

        if (!req.file) return ApiResponse.error(res, 'Face image is required', 400);

        // Call Python face service
        const pythonFormData = new FormData();
        const fs = await import('node:fs');
        const fileContent = fs.readFileSync(req.file.path);
        const blob = new Blob([fileContent], { type: req.file.mimetype });

        pythonFormData.append('file', blob, req.file.originalname || 'face.jpg');
        pythonFormData.append('user_id', user._id.toString());
        pythonFormData.append('user_name', user.name);

        const faceServiceUrl = process.env.FACE_SERVICE_URL || 'http://localhost:8000';
        const response = await fetch(`${faceServiceUrl}/api/enroll/`, {
            method: 'POST',
            body: pythonFormData,
        });

        const result = await response.json();

        // Cleanup before response
        try { fs.unlinkSync(req.file.path); } catch (e) { console.error('Cleanup error:', e); }

        if (!response.ok || !result.success) {
            const errorMessage = result.detail || result.message || 'AI Enrollment failed';
            return ApiResponse.error(res, errorMessage, 400);
        }

        user.faceEnrolled = true;
        user.faceEmbeddingId = result.embedding_id || user._id.toString();
        await user.save({ validateBeforeSave: false });

        await AuditLog.create({
            action: 'face_enrolled',
            performedBy: req.user?._id || user._id, // Fallback if no user in req
            targetUser: user._id,
            ipAddress: req.ip,
        });

        return ApiResponse.success(res, { faceEnrolled: true, result }, 'Face enrolled successfully');
    } catch (error) {
        // If Python service is down, return graceful error
        if (error.cause?.code === 'ECONNREFUSED') {
            return ApiResponse.error(res, 'Face recognition service is not available', 503);
        }
        next(error);
    }
};

// @desc    Get user attendance summary
// @route   GET /api/v1/users/:id/attendance-summary
export const getUserAttendanceSummary = async (req, res, next) => {
    try {
        const userId = req.params.id;

        const stats = await Attendance.aggregate([
            { $match: { user: (await import('mongoose')).default.Types.ObjectId.createFromHexString(userId) } },
            {
                $group: {
                    _id: null,
                    totalDays: { $sum: 1 },
                    present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                    absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
                    late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
                    excused: { $sum: { $cond: [{ $eq: ['$status', 'excused'] }, 1, 0] } },
                },
            },
        ]);

        const s = stats[0] || { totalDays: 0, present: 0, absent: 0, late: 0, excused: 0 };
        s.percentage = s.totalDays > 0 ? Math.round(((s.present + s.late) / s.totalDays) * 100 * 100) / 100 : 0;

        // Monthly breakdown
        const monthly = await Attendance.aggregate([
            { $match: { user: (await import('mongoose')).default.Types.ObjectId.createFromHexString(userId) } },
            {
                $group: {
                    _id: { $substr: ['$date', 0, 7] }, // "2026-03"
                    total: { $sum: 1 },
                    present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                    absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
                    late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
                },
            },
            { $sort: { _id: -1 } },
            { $limit: 6 },
        ]);

        return ApiResponse.success(res, { ...s, monthlyBreakdown: monthly });
    } catch (error) {
        next(error);
    }
};
