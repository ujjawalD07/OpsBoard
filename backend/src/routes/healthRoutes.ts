import { Router } from 'express';
import { getOverallHealthSummary, getServiceHealthHistory } from '../controllers/healthController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.get('/summary', getOverallHealthSummary);
router.get('/:id/health', getServiceHealthHistory);

export default router;

