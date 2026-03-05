import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
    {
        name: { type: String },
        department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
        startedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },
        startTime: { type: Date, required: true },
        endTime: { type: Date },
        isActive: { type: Boolean, default: true },
        totalDetected: { type: Number, default: 0 },
        scheduledTime: { type: String }, // "09:00"
        lateThresholdMinutes: { type: Number, default: 15 },
    },
    { timestamps: true }
);

sessionSchema.index({ isActive: 1 });

const Session = mongoose.model('Session', sessionSchema);
export default Session;
