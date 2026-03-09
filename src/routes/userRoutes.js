import express from 'express';
import {
  getUsers,
  getUser,
  updateUser,
  deleteUser,
} from '../controllers/userController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateUserSchema } from '../validators/userValidator.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

// All routes require manager or admin role
router.use(authorize('manager', 'admin'));

router.route('/')
  .get(getUsers);

router.route('/:id')
  .get(getUser)
  .put(validate(updateUserSchema), updateUser)
  .delete(authorize('admin'), deleteUser);

export default router;
