import express, { Request, Response } from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import serviceRoutes from './routes/serviceRoutes.js';
import deploymentRoutes from './routes/deploymentRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import eventRoutes from './routes/eventRoutes.js';
import k8sRoutes from './routes/k8sRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

export const createApp = () => {
  const app = express();

  // Basic Middleware
  app.use(cors());
  app.use(express.json());

  // Request logger in dev
  app.use((req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      console.log(`[HTTP] ${req.method} ${req.originalUrl} ${res.statusCode} (${duration}ms)`);
    });
    next();
  });

  // Liveness probe endpoint for Kubernetes / Docker healthcheck
  app.get('/health', (req: Request, res: Response) => {
    res.status(200).json({ status: 'UP', timestamp: new Date().toISOString() });
  });

  // API Routes
  app.use('/api/auth', authRoutes);
  app.use('/api/services', serviceRoutes);
  app.use('/api/deployments', deploymentRoutes);
  app.use('/api/health', healthRoutes);
  app.use('/api/events', eventRoutes);
  app.use('/api/k8s', k8sRoutes);

  // 404 Handler
  app.use((req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} not found` },
    });
  });

  // Global Error Handler
  app.use(errorHandler);

  return app;
};

