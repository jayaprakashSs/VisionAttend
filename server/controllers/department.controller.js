import Department from '../models/Department.model.js';
import AuditLog from '../models/AuditLog.model.js';
import { ApiResponse } from '../utils/apiResponse.js';

// @desc    Get all departments
// @route   GET /api/v1/departments
export const getDepartments = async (req, res, next) => {
    try {
        const departments = await Department.find({ isActive: true })
            .populate('head', 'name email')
            .sort({ name: 1 });
        return ApiResponse.success(res, departments);
    } catch (error) {
        next(error);
    }
};

// @desc    Create department
// @route   POST /api/v1/departments
export const createDepartment = async (req, res, next) => {
    try {
        const { name, code, head, description } = req.body;
        const dept = await Department.create({ name, code, head, description });

        await AuditLog.create({
            action: 'department_created',
            performedBy: req.user._id,
            details: { name, code },
            ipAddress: req.ip,
        });

        return ApiResponse.created(res, dept, 'Department created');
    } catch (error) {
        next(error);
    }
};

// @desc    Update department
// @route   PUT /api/v1/departments/:id
export const updateDepartment = async (req, res, next) => {
    try {
        const dept = await Department.findByIdAndUpdate(req.params.id, req.body, {
            new: true, runValidators: true,
        });
        if (!dept) return ApiResponse.error(res, 'Department not found', 404);
        return ApiResponse.success(res, dept, 'Department updated');
    } catch (error) {
        next(error);
    }
};

// @desc    Delete department
// @route   DELETE /api/v1/departments/:id
export const deleteDepartment = async (req, res, next) => {
    try {
        const dept = await Department.findByIdAndUpdate(req.params.id, { isActive: false });
        if (!dept) return ApiResponse.error(res, 'Department not found', 404);
        return ApiResponse.success(res, null, 'Department deactivated');
    } catch (error) {
        next(error);
    }
};
