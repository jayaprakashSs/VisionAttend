import mongoose from 'mongoose';

const departmentSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, unique: true, trim: true },
        code: { type: String, required: true, unique: true, uppercase: true, trim: true },
        head: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        description: { type: String },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

const Department = mongoose.model('Department', departmentSchema);
export default Department;
