import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordEvent } from '../services/eventService.js';
import { EventSeverity } from '../types/index.js';

export const recordDeployment = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const {
      service_id,
      service_name,
      version,
      commit_sha,
      environment = 'production',
      status = 'success',
      deployed_by = 'CI/CD Pipeline',
    } = req.body;

    if (!version || !commit_sha) {
      throw new AppError('version and commit_sha are required', 400, 'INVALID_INPUT');
    }

    let targetServiceId = service_id;

    // Support looking up service by name if service_id wasn't provided directly by CI
    if (!targetServiceId && service_name) {
      const svcRes = await query('SELECT id FROM services WHERE LOWER(name) = LOWER($1) LIMIT 1', [service_name]);
      if (svcRes.rows.length > 0) {
        targetServiceId = svcRes.rows[0].id;
      }
    }

    if (!targetServiceId) {
      throw new AppError('Valid service_id or service_name is required', 400, 'MISSING_SERVICE');
    }

    const svcCheck = await query('SELECT name FROM services WHERE id = $1', [targetServiceId]);
    if (svcCheck.rows.length === 0) {
      throw new AppError('Target service does not exist', 404, 'SERVICE_NOT_FOUND');
    }
    const serviceName = svcCheck.rows[0].name;

    const result = await query(
      `INSERT INTO deployments (service_id, version, commit_sha, environment, status, deployed_by, started_at, ended_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
       RETURNING *`,
      [targetServiceId, version, commit_sha, environment, status, deployed_by]
    );

    const deployment = result.rows[0];

    const severity: EventSeverity = status === 'failed' ? 'critical' : 'info';
    await recordEvent({
      service_id: targetServiceId,
      type: 'DEPLOYMENT',
      severity,
      message: `Deployment ${status.toUpperCase()} for ${serviceName} (${version} - ${commit_sha.slice(0, 7)})`,
      metadata: {
        deploymentId: deployment.id,
        version,
        commitSha: commit_sha,
        status,
        deployedBy: deployed_by,
      },
    });

    res.status(201).json({
      success: true,
      data: deployment,
    });
  } catch (err) {
    next(err);
  }
};

export const getDeployments = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { service_id, limit = '50' } = req.query;
    let sql = `
      SELECT d.*, s.name as service_name
      FROM deployments d
      JOIN services s ON d.service_id = s.id
    `;
    const params: unknown[] = [];

    if (service_id && typeof service_id === 'string') {
      sql += ' WHERE d.service_id = $1';
      params.push(service_id);
    }

    sql += ' ORDER BY d.started_at DESC LIMIT $' + (params.length + 1);
    params.push(parseInt(limit as string, 10) || 50);

    const result = await query(sql, params);

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

