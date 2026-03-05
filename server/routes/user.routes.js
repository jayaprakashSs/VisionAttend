import { Router } from 'express';
import {
    getUsers, getUser, createUser, updateUser, deleteUser,
    enrollFace, getUserAttendanceSummary,
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/role.middleware.js';
import { uploadAvatar, uploadFace } from '../middleware/upload.middleware.js';

const router = Router();

// All routes require authentication
router.use(protect);

router.route('/')
    .get(authorize('admin', 'super_admin'), getUsers)
    .post(authorize('admin', 'super_admin'), uploadAvatar.single('avatar'), createUser);

router.route('/:id')
    .get(getUser)
    .put(authorize('admin', 'super_admin'), uploadAvatar.single('avatar'), updateUser)
    .delete(authorize('super_admin'), deleteUser);

router.post('/:id/enroll-face', authorize('admin', 'super_admin'), uploadFace.single('faceImage'), enrollFace);
router.get('/:id/attendance-summary', getUserAttendanceSummary);

export default router;
