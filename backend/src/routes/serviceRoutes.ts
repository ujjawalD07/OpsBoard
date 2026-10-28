import { Router } from 'express';
import {
  listServices,
  createService,
  getServiceById,
  updateService,
  deleteService,
} from '../controllers/serviceController.js';
import { authenticateToken } from '../middleware/auth.js';

const router = Router();

router.use(authenticateToken);

router.get('/', listServices);
router.post('/', createService);
router.get('/:id', getServiceById);
router.put('/:id', updateService);
router.delete('/:id', deleteService);

export default router;

