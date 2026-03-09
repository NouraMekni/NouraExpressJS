import express from 'express';
import { getStatistics } from '../controllers/statisticsController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// All routes require authentication
router.use(protect);

router.get('/', getStatistics);

export default router;
