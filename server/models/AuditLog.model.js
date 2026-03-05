import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
    {
        action: {
            type: String,
            required: true,
            enum: [
                'login', 'logout', 'user_created', 'user_updated', 'user_deleted',
                'face_enrolled', 'attendance_override', 'session_started', 'session_ended',
                'role_changed', 'department_created', 'report_exported', 'settings_updated',
            ],
        },
        performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
        targetUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        details: { type: mongoose.Schema.Types.Mixed },
        ipAddress: { type: String },
        userAgent: { type: String },
    },
    { timestamps: true }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ action: 1 });
auditLogSchema.index({ performedBy: 1 });

const AuditLog = mongoose.model('AuditLog', auditLogSchema);
export default AuditLog;
