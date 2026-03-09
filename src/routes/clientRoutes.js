import express from 'express';
import {
  getClients,
  getClient,
  createClient,
  updateClient,
  deleteClient,
} from '../controllers/clientController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createClientSchema, updateClientSchema } from '../validators/clientValidator.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getClients)
  .post(validate(createClientSchema), createClient);

router.route('/:id')
  .get(getClient)
  .put(validate(updateClientSchema), updateClient)
  .delete(authorize('manager', 'admin'), deleteClient);

export default router;
