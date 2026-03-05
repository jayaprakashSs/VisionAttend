import { Router } from 'express';
import { login, register, refreshTokenHandler, getMe, logout } from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

router.post('/login', login);
router.post('/register', register);
router.post('/refresh', refreshTokenHandler);
router.get('/me', protect, getMe);
router.post('/logout', protect, logout);

export default router;
