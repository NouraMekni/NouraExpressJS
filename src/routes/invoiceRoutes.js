import express from 'express';
import {
  getInvoices,
  getInvoice,
  createInvoice,
  updateInvoice,
  deleteInvoice,
} from '../controllers/invoiceController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createInvoiceSchema, updateInvoiceSchema } from '../validators/invoiceValidator.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getInvoices)
  .post(validate(createInvoiceSchema), createInvoice);

router.route('/:id')
  .get(getInvoice)
  .put(validate(updateInvoiceSchema), updateInvoice)
  .delete(authorize('manager', 'admin'), deleteInvoice);

export default router;
