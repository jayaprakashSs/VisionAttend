import Organization from '../models/Organization.model.js';
import Site from '../models/Site.model.js';
import User from '../models/User.model.js';
import { ApiResponse } from '../utils/apiResponse.js';
import crypto from 'crypto';

// --- Organizations ---
export const createOrganization = async (req, res) => {
    try {
        const { name, code, address, contactEmail } = req.body;
        // Auto-generate a simple API Key
        const apiKey = crypto.randomBytes(24).toString('hex');

        const org = await Organization.create({ name, code, address, contactEmail, apiKey });
        return ApiResponse.created(res, org, 'Organization created');
    } catch (err) {
        return ApiResponse.error(res, err.message, 400);
    }
};

export const getAllOrganizations = async (req, res) => {
    try {
        const orgs = await Organization.find();
        return ApiResponse.success(res, orgs);
    } catch (err) {
        return ApiResponse.error(res, err.message);
    }
};

// --- Sites ---
export const createSite = async (req, res) => {
    try {
        const { name, code, organizationId, location } = req.body;
        const site = await Site.create({ name, code, organization: organizationId, location });
        return ApiResponse.created(res, site, 'Site created');
    } catch (err) {
        return ApiResponse.error(res, err.message, 400);
    }
};

export const getSitesByOrg = async (req, res) => {
    try {
        const sites = await Site.find({ organization: req.params.orgId });
        return ApiResponse.success(res, sites);
    } catch (err) {
        return ApiResponse.error(res, err.message);
    }
};

// --- SuperAdmin User Creation ---
export const createSuperAdminUser = async (req, res) => {
    try {
        const { name, email, password, role, organization, site, department, rollNumber, employeeId } = req.body;

        const userExists = await User.findOne({ email });
        if (userExists) return ApiResponse.error(res, 'User already exists', 400);

        const user = await User.create({
            name, email, password, role,
            organization, site, department,
            rollNumber, employeeId
        });

        return ApiResponse.created(res, user, 'User created by Super Admin');
    } catch (err) {
        return ApiResponse.error(res, err.message, 400);
    }
};

export const regenerateOrgApiKey = async (req, res) => {
    try {
        const apiKey = crypto.randomBytes(24).toString('hex');
        const org = await Organization.findByIdAndUpdate(
            req.params.orgId,
            { apiKey },
            { new: true }
        );
        return ApiResponse.success(res, { apiKey: org.apiKey }, 'API Key regenerated');
    } catch (err) {
        return ApiResponse.error(res, err.message);
    }
};
