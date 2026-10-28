import { Router } from 'express';
import { getEvents } from '../controllers/eventController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);
router.get('/', getEvents);

export default router;

