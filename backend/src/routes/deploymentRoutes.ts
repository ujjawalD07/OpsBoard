import { Router } from 'express';
import { recordDeployment, getDeployments } from '../controllers/deploymentController.js';
import { authenticateApiKeyOrToken, authenticateToken } from '../middleware/auth.js';

const router = Router();

// Ingest from CI/CD accepts API key or Bearer token
router.post('/', authenticateApiKeyOrToken, recordDeployment);

// Fetching history requires normal user authentication
router.get('/', authenticateToken, getDeployments);

export default router;

