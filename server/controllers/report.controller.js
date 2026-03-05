import Attendance from '../models/Attendance.model.js';
import User from '../models/User.model.js';
import AuditLog from '../models/AuditLog.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

// @desc    Get report analytics
// @route   GET /api/v1/reports/analytics
export const getReportAnalytics = async (req, res, next) => {
    try {
        const { startDate, endDate, department } = req.query;

        const matchStage = {};
        if (startDate && endDate) matchStage.date = { $gte: startDate, $lte: endDate };

        // Overall attendance
        const overall = await Attendance.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                    late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
                    absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
                },
            },
        ]);

        // Top absentees
        const topAbsentees = await Attendance.aggregate([
            { $match: { ...matchStage, status: 'absent' } },
            { $group: { _id: '$user', count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 10 },
            {
                $lookup: {
                    from: 'users', localField: '_id', foreignField: '_id', as: 'userInfo',
                },
            },
            { $unwind: '$userInfo' },
            {
                $project: {
                    _id: 1,
                    count: 1,
                    name: '$userInfo.name',
                    rollNumber: '$userInfo.rollNumber',
                    email: '$userInfo.email',
                },
            },
        ]);

        // Daily trend
        const dailyTrend = await Attendance.aggregate([
            { $match: matchStage },
            {
                $group: {
                    _id: '$date',
                    total: { $sum: 1 },
                    present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
                },
            },
            { $sort: { _id: 1 } },
            { $limit: 30 },
        ]);

        const o = overall[0] || { total: 0, present: 0, late: 0, absent: 0 };

        return ApiResponse.success(res, {
            overallAttendance: o.total > 0 ? Math.round(((o.present + o.late) / o.total) * 100 * 10) / 10 : 0,
            totalRecords: o.total,
            present: o.present,
            late: o.late,
            absent: o.absent,
            topAbsentees,
            dailyTrend: dailyTrend.map((d) => ({
                date: d._id,
                rate: d.total > 0 ? Math.round((d.present / d.total) * 100) : 0,
            })),
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Export attendance report
// @route   GET /api/v1/reports/export
export const exportReport = async (req, res, next) => {
    try {
        const { format = 'csv', startDate, endDate, department, userId } = req.query;

        const query = {};
        if (startDate && endDate) query.date = { $gte: startDate, $lte: endDate };
        if (userId) query.user = userId;

        const records = await Attendance.find(query)
            .populate('user', 'name rollNumber email')
            .sort({ date: -1, checkIn: -1 });

        if (format === 'csv') {
            const header = 'Name,Roll Number,Email,Date,Check In,Status,Confidence,Late Minutes\n';
            const rows = records.map((r) =>
                `"${r.user?.name}","${r.user?.rollNumber}","${r.user?.email}","${r.date}","${r.checkIn || ''}","${r.status}","${r.confidence || ''}","${r.lateMinutes}"`
            ).join('\n');

            await AuditLog.create({
                action: 'report_exported',
                performedBy: req.user._id,
                details: { format, startDate, endDate, recordCount: records.length },
                ipAddress: req.ip,
            });

            res.setHeader('Content-Type', 'text/csv');
            res.setHeader('Content-Disposition', `attachment; filename=attendance_report_${Date.now()}.csv`);
            return res.send(header + rows);
        }

        // JSON format as default
        return ApiResponse.success(res, records);
    } catch (error) {
        next(error);
    }
};

// @desc    Get audit logs
// @route   GET /api/v1/reports/audit
export const getAuditLogs = async (req, res, next) => {
    try {
        const { page = 1, limit = 50, action } = req.query;
        const query = {};
        if (action) query.action = action;

        const skip = (Number(page) - 1) * Number(limit);
        const [logs, total] = await Promise.all([
            AuditLog.find(query)
                .populate('performedBy', 'name email role')
                .populate('targetUser', 'name email')
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(Number(limit)),
            AuditLog.countDocuments(query),
        ]);

        return ApiResponse.paginated(res, logs, {
            total, page: Number(page), pages: Math.ceil(total / Number(limit)),
        });
    } catch (error) {
        next(error);
    }
};
