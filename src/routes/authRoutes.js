import express from 'express';
import {
  register,
  login,
  getMe,
} from '../controllers/authController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { registerSchema, loginSchema } from '../validators/userValidator.js';

const router = express.Router();

router.post('/register', protect, authorize('admin'), validate(registerSchema), register);
router.post('/login', validate(loginSchema), login);
router.get('/me', protect, getMe);

export default router;
