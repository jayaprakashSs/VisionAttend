import mongoose from 'mongoose';

const siteSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true },
        code: { type: String, required: true, uppercase: true, trim: true },
        organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
        location: { type: String },
        contactPhone: { type: String },
        isActive: { type: Boolean, default: true },
    },
    { timestamps: true }
);

// Ensure code is unique within organization
siteSchema.index({ code: 1, organization: 1 }, { unique: true });

const Site = mongoose.model('Site', siteSchema);
export default Site;
