import { Router } from 'express';
import { getK8sOverview } from '../controllers/k8sController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);
router.get('/overview', getK8sOverview);

export default router;

