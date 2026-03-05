import { Router } from 'express';
import {
    getDepartments, createDepartment, updateDepartment, deleteDepartment,
} from '../controllers/department.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';

const router = Router();

router.use(protect);

router.route('/')
    .get(getDepartments)
    .post(authorize('admin', 'super_admin'), createDepartment);

router.route('/:id')
    .put(authorize('admin', 'super_admin'), updateDepartment)
    .delete(authorize('super_admin'), deleteDepartment);

export default router;
