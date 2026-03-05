import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: [true, 'Name is required'], trim: true },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
        },
        password: { type: String, required: true, minlength: 6, select: false },
        role: {
            type: String,
            enum: ['super_admin', 'admin', 'teacher', 'student'],
            default: 'student',
        },
        department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
        organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization' },
        site: { type: mongoose.Schema.Types.ObjectId, ref: 'Site' },
        rollNumber: { type: String, sparse: true },
        employeeId: { type: String, sparse: true },
        phone: { type: String },
        avatar: { type: String, default: '' },
        faceEnrolled: { type: Boolean, default: false },
        faceEmbeddingId: { type: String },
        isActive: { type: Boolean, default: true },
        lastLogin: { type: Date },
        refreshToken: { type: String, select: false },
    },
    { timestamps: true }
);

// Hash password before saving
userSchema.pre('save', async function () {
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 12);
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

// Remove sensitive fields from JSON
userSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    delete obj.refreshToken;
    return obj;
};

const User = mongoose.model('User', userSchema);
export default User;
