import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, unique: true, trim: true },
        code: { type: String, required: true, unique: true, uppercase: true, trim: true },
        apiKey: { type: String, unique: true }, // For API based recognition
        address: { type: String },
        contactEmail: { type: String },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

const Organization = mongoose.model('Organization', organizationSchema);
export default Organization;
