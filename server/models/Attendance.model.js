import mongoose from 'mongoose';

const attendanceSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        session: { type: mongoose.Schema.Types.ObjectId, ref: 'Session' },
        date: { type: String, required: true }, // "2026-03-05"
        checkIn: { type: String }, // "09:02:35"
        checkOut: { type: String },
        status: {
            type: String,
            enum: ['present', 'absent', 'late', 'excused'],
            default: 'absent',
        },
        isLate: { type: Boolean, default: false },
        lateMinutes: { type: Number, default: 0 },
        confidence: { type: Number }, // face recognition score 0-1
        capturedImage: { type: String },
        isManual: { type: Boolean, default: false },
        overriddenBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        overrideNote: { type: String },
        location: {
            lat: { type: Number },
            lng: { type: Number },
        },
    },
    { timestamps: true }
);

// Compound index — one attendance per user per date
attendanceSchema.index({ user: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1, status: 1 });
attendanceSchema.index({ session: 1 });

const Attendance = mongoose.model('Attendance', attendanceSchema);
export default Attendance;
