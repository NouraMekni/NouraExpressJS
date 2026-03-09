import express from 'express';
import {
  getCollectionActions,
  getCollectionAction,
  createCollectionAction,
  updateCollectionAction,
  deleteCollectionAction,
} from '../controllers/collectionActionController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCollectionActionSchema, updateCollectionActionSchema } from '../validators/collectionActionValidator.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.route('/')
  .get(getCollectionActions)
  .post(validate(createCollectionActionSchema), createCollectionAction);

router.route('/:id')
  .get(getCollectionAction)
  .put(validate(updateCollectionActionSchema), updateCollectionAction)
  .delete(authorize('manager', 'admin'), deleteCollectionAction);

export default router;
