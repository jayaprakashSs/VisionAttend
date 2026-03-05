import Attendance from '../models/Attendance.model.js';
import Session from '../models/Session.model.js';
import User from '../models/User.model.js';
import AuditLog from '../models/AuditLog.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { getIO } from '../config/socket.js';

// Helper: get today's date string
const getTodayStr = () => {
    const d = new Date();
    return d.toISOString().split('T')[0];
};

// Helper: get current time string
const getTimeStr = () => {
    return new Date().toLocaleTimeString('en-GB', { hour12: false });
};

// @desc    Record attendance (called by Python face service or manually)
// @route   POST /api/v1/attendance/recognize
export const recordAttendance = async (req, res, next) => {
    try {
        const { userId, confidence, sessionId, capturedImagePath } = req.body;

        if (!userId) return ApiResponse.error(res, 'userId is required', 400);

        const user = await User.findById(userId);
        if (!user) return ApiResponse.error(res, 'User not found', 404);

        const today = getTodayStr();
        const currentTime = getTimeStr();

        // Check if already marked today
        let attendance = await Attendance.findOne({ user: userId, date: today });

        if (attendance) {
            // Already marked, update checkout time
            attendance.checkOut = currentTime;
            await attendance.save();
            return ApiResponse.success(res, attendance, 'Check-out recorded');
        }

        // Determine late status
        let status = 'present';
        let isLate = false;
        let lateMinutes = 0;

        if (sessionId) {
            const session = await Session.findById(sessionId);
            if (session?.scheduledTime) {
                const [schedH, schedM] = session.scheduledTime.split(':').map(Number);
                const [curH, curM] = currentTime.split(':').map(Number);
                const diffMin = (curH * 60 + curM) - (schedH * 60 + schedM);
                const threshold = session.lateThresholdMinutes || 15;

                if (diffMin > threshold) {
                    status = 'late';
                    isLate = true;
                    lateMinutes = diffMin;
                }
            }
        }

        attendance = await Attendance.create({
            user: userId,
            session: sessionId || undefined,
            date: today,
            checkIn: currentTime,
            status,
            isLate,
            lateMinutes,
            confidence: confidence || 0,
            capturedImage: capturedImagePath || '',
        });

        // Update session counter
        if (sessionId) {
            await Session.findByIdAndUpdate(sessionId, { $inc: { totalDetected: 1 } });
        }

        // Populate user info
        await attendance.populate('user', 'name rollNumber email department');

        // Emit real-time event
        try {
            const io = getIO();
            io.emit('attendance:new', attendance);
            if (sessionId) {
                io.to(`session:${sessionId}`).emit('attendance:new', attendance);
            }
        } catch (e) {
            // Socket might not be initialized yet
        }

        return ApiResponse.created(res, attendance, 'Attendance recorded');
    } catch (error) {
        // Handle duplicate key (already marked)
        if (error.code === 11000) {
            return ApiResponse.error(res, 'Attendance already recorded for this date', 400);
        }
        next(error);
    }
};

// @desc    Get attendance records (filtered)
// @route   GET /api/v1/attendance
export const getAttendance = async (req, res, next) => {
    try {
        const {
            page = 1, limit = 50, date, startDate, endDate,
            userId, department, status, sessionId,
        } = req.query;

        const query = {};
        if (date) query.date = date;
        if (startDate && endDate) query.date = { $gte: startDate, $lte: endDate };
        if (userId) query.user = userId;
        if (status) query.status = status;
        if (sessionId) query.session = sessionId;

        // If teacher, filter only their department students
        if (req.user.role === 'teacher' && req.user.department) {
            const deptUsers = await User.find({ department: req.user.department }).select('_id');
            query.user = { $in: deptUsers.map((u) => u._id) };
        }

        // If student, only their own
        if (req.user.role === 'student') {
            query.user = req.user._id;
        }

        const skip = (Number(page) - 1) * Number(limit);
        const [records, total] = await Promise.all([
            Attendance.find(query)
                .populate('user', 'name rollNumber email avatar department')
                .populate('session', 'name scheduledTime')
                .populate('overriddenBy', 'name')
                .sort({ date: -1, checkIn: -1 })
                .skip(skip)
                .limit(Number(limit)),
            Attendance.countDocuments(query),
        ]);

        return ApiResponse.paginated(
            res, records,
            { total, page: Number(page), pages: Math.ceil(total / Number(limit)) }
        );
    } catch (error) {
        next(error);
    }
};

// @desc    Get today's attendance
// @route   GET /api/v1/attendance/today
export const getTodayAttendance = async (req, res, next) => {
    try {
        const today = getTodayStr();
        const records = await Attendance.find({ date: today })
            .populate('user', 'name rollNumber email avatar department')
            .sort({ checkIn: -1 });

        // Get counts
        const present = records.filter((r) => r.status === 'present').length;
        const late = records.filter((r) => r.status === 'late').length;
        const absent = records.filter((r) => r.status === 'absent').length;
        const totalEnrolled = await User.countDocuments({ isActive: true, role: 'student' });

        return ApiResponse.success(res, {
            date: today,
            records,
            stats: {
                present,
                late,
                absent: totalEnrolled - present - late,
                totalEnrolled,
                attendanceRate: totalEnrolled > 0 ? Math.round(((present + late) / totalEnrolled) * 100) : 0,
            },
        });
    } catch (error) {
        next(error);
    }
};

// @desc    Manual override
// @route   PUT /api/v1/attendance/:id/override
export const overrideAttendance = async (req, res, next) => {
    try {
        const { status, reason, note } = req.body;

        const attendance = await Attendance.findByIdAndUpdate(
            req.params.id,
            {
                status,
                isManual: true,
                overriddenBy: req.user._id,
                overrideNote: note || reason,
            },
            { new: true }
        ).populate('user', 'name rollNumber');

        if (!attendance) return ApiResponse.error(res, 'Attendance record not found', 404);

        await AuditLog.create({
            action: 'attendance_override',
            performedBy: req.user._id,
            targetUser: attendance.user._id,
            details: { status, reason, note, date: attendance.date },
            ipAddress: req.ip,
        });

        return ApiResponse.success(res, attendance, 'Attendance overridden');
    } catch (error) {
        next(error);
    }
};

// @desc    Get own attendance (student)
// @route   GET /api/v1/attendance/my
export const getMyAttendance = async (req, res, next) => {
    try {
        const { page = 1, limit = 30, startDate, endDate } = req.query;
        const query = { user: req.user._id };

        if (startDate && endDate) query.date = { $gte: startDate, $lte: endDate };

        const skip = (Number(page) - 1) * Number(limit);
        const [records, total] = await Promise.all([
            Attendance.find(query).sort({ date: -1 }).skip(skip).limit(Number(limit)),
            Attendance.countDocuments(query),
        ]);

        return ApiResponse.paginated(
            res, records,
            { total, page: Number(page), pages: Math.ceil(total / Number(limit)) }
        );
    } catch (error) {
        next(error);
    }
};

// @desc    Start attendance session
// @route   POST /api/v1/attendance/session/start
export const startSession = async (req, res, next) => {
    try {
        const { name, departmentId, scheduledTime, lateThresholdMinutes } = req.body;

        const session = await Session.create({
            name: name || `Session ${new Date().toLocaleDateString()}`,
            department: departmentId,
            startedBy: req.user._id,
            startTime: new Date(),
            scheduledTime: scheduledTime || '09:00',
            lateThresholdMinutes: lateThresholdMinutes || 15,
        });

        await AuditLog.create({
            action: 'session_started',
            performedBy: req.user._id,
            details: { sessionId: session._id, name: session.name },
            ipAddress: req.ip,
        });

        return ApiResponse.created(res, session, 'Session started');
    } catch (error) {
        next(error);
    }
};

// @desc    End attendance session
// @route   POST /api/v1/attendance/session/end
export const endSession = async (req, res, next) => {
    try {
        const { sessionId } = req.body;

        const session = await Session.findByIdAndUpdate(
            sessionId,
            { isActive: false, endTime: new Date() },
            { new: true }
        );

        if (!session) return ApiResponse.error(res, 'Session not found', 404);

        // Mark absent for students not detected in session
        if (session.department) {
            const deptStudents = await User.find({
                department: session.department,
                role: 'student',
                isActive: true,
            }).select('_id');

            const today = getTodayStr();
            const markedStudents = await Attendance.find({
                session: sessionId,
                date: today,
            }).select('user');

            const markedIds = new Set(markedStudents.map((a) => a.user.toString()));
            const absentStudents = deptStudents.filter((s) => !markedIds.has(s._id.toString()));

            if (absentStudents.length > 0) {
                const absentRecords = absentStudents.map((s) => ({
                    user: s._id,
                    session: sessionId,
                    date: today,
                    status: 'absent',
                }));

                await Attendance.insertMany(absentRecords, { ordered: false }).catch(() => { });
            }
        }

        await AuditLog.create({
            action: 'session_ended',
            performedBy: req.user._id,
            details: { sessionId, totalDetected: session.totalDetected },
            ipAddress: req.ip,
        });

        return ApiResponse.success(res, session, 'Session ended');
    } catch (error) {
        next(error);
    }
};

// @desc    Get analytics dashboard data
// @route   GET /api/v1/attendance/analytics
export const getAnalytics = async (req, res, next) => {
    try {
        const today = getTodayStr();

        // Today's stats
        const todayRecords = await Attendance.find({ date: today });
        const totalEnrolled = await User.countDocuments({ isActive: true, role: 'student' });
        const presentToday = todayRecords.filter((r) => r.status === 'present').length;
        const lateToday = todayRecords.filter((r) => r.status === 'late').length;
        const absentToday = totalEnrolled - presentToday - lateToday;

        // Weekly data (last 7 days)
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        const weekStr = weekAgo.toISOString().split('T')[0];

        const weeklyRaw = await Attendance.aggregate([
            { $match: { date: { $gte: weekStr, $lte: today } } },
            {
                $group: {
                    _id: '$date',
                    present: { $sum: { $cond: [{ $eq: ['$status', 'present'] }, 1, 0] } },
                    absent: { $sum: { $cond: [{ $eq: ['$status', 'absent'] }, 1, 0] } },
                    late: { $sum: { $cond: [{ $eq: ['$status', 'late'] }, 1, 0] } },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        const weeklyData = weeklyRaw.map((d) => ({
            day: dayNames[new Date(d._id).getDay()],
            date: d._id,
            present: d.present,
            absent: d.absent,
            late: d.late,
        }));

        // Monthly trend (last 6 months)
        const sixMonthsAgo = new Date();
        sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
        const sixMonthStr = sixMonthsAgo.toISOString().split('T')[0];

        const trendData = await Attendance.aggregate([
            { $match: { date: { $gte: sixMonthStr } } },
            {
                $group: {
                    _id: { $substr: ['$date', 0, 7] },
                    total: { $sum: 1 },
                    present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
                },
            },
            { $sort: { _id: 1 } },
        ]);

        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const trend = trendData.map((t) => ({
            month: monthNames[parseInt(t._id.split('-')[1]) - 1],
            rate: t.total > 0 ? Math.round((t.present / t.total) * 100) : 0,
        }));

        // Department breakdown
        const deptBreakdown = await Attendance.aggregate([
            {
                $lookup: {
                    from: 'users', localField: 'user', foreignField: '_id', as: 'userInfo',
                },
            },
            { $unwind: '$userInfo' },
            {
                $lookup: {
                    from: 'departments', localField: 'userInfo.department', foreignField: '_id', as: 'deptInfo',
                },
            },
            { $unwind: { path: '$deptInfo', preserveNullAndEmptyArrays: true } },
            {
                $group: {
                    _id: '$deptInfo.code',
                    name: { $first: '$deptInfo.name' },
                    total: { $sum: 1 },
                    present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
                },
            },
        ]);

        const colors = ['#6EE7F7', '#A78BFA', '#34D399', '#FCD34D', '#F87171', '#60A5FA'];
        const deptData = deptBreakdown.map((d, i) => ({
            name: d._id || 'Unassigned',
            fullName: d.name || 'Unassigned',
            value: d.total > 0 ? Math.round((d.present / d.total) * 100) : 0,
            color: colors[i % colors.length],
        }));

        // Average late minutes
        const avgLateResult = await Attendance.aggregate([
            { $match: { isLate: true, date: today } },
            { $group: { _id: null, avg: { $avg: '$lateMinutes' } } },
        ]);
        const avgLateMinutes = avgLateResult[0]?.avg ? Math.round(avgLateResult[0].avg) : 0;

        // Overall attendance rate (last 30 days)
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const thirtyStr = thirtyDaysAgo.toISOString().split('T')[0];

        const overallStats = await Attendance.aggregate([
            { $match: { date: { $gte: thirtyStr } } },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    present: { $sum: { $cond: [{ $in: ['$status', ['present', 'late']] }, 1, 0] } },
                },
            },
        ]);

        const overallRate = overallStats[0]
            ? Math.round((overallStats[0].present / overallStats[0].total) * 100)
            : 0;

        // Recent detections (last 10)
        const recentDetections = await Attendance.find({ date: today })
            .populate('user', 'name rollNumber avatar department')
            .sort({ checkIn: -1 })
            .limit(10);

        return ApiResponse.success(res, {
            today: {
                present: presentToday,
                late: lateToday,
                absent: absentToday,
                totalEnrolled,
                attendanceRate: totalEnrolled > 0 ? Math.round(((presentToday + lateToday) / totalEnrolled) * 100) : 0,
                avgLateMinutes,
            },
            overallRate,
            weeklyData,
            trendData: trend,
            deptData,
            recentDetections,
        });
    } catch (error) {
        next(error);
    }
};
