import express from 'express';
import {
  getPayments,
  getPayment,
  createPayment,
  updatePayment,
  deletePayment,
} from '../controllers/paymentController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createPaymentSchema } from '../validators/paymentValidator.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getPayments)
  .post(validate(createPaymentSchema), createPayment);

router.route('/:id')
  .get(getPayment)
  .put(authorize('manager', 'admin'), updatePayment)
  .delete(authorize('manager', 'admin'), deletePayment);

export default router;
