import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    account_type: string;
  };
}

export const authenticateToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: 'Authentication token required' },
    });
    return;
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as { id: string; email: string; role: string; account_type: string };
    req.user = decoded;
    next();
  } catch (err) {
    res.status(403).json({
      success: false,
      error: { code: 'FORBIDDEN', message: 'Invalid or expired token' },
    });
    return;
  }
};

export const authenticateApiKeyOrToken = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const apiKeyHeader = req.headers['x-api-key'] || req.headers['x-opsboard-token'];
  if (apiKeyHeader && apiKeyHeader === config.apiKeySecret) {
    req.user = { id: 'ci-runner', email: 'ci@opsboard.local', role: 'operator', account_type: 'team' };
    next();
    return;
  }

  // Fallback to Bearer token
  authenticateToken(req, res, next);
};

