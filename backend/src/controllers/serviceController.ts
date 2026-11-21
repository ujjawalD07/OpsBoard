import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { AuthRequest } from '../middleware/auth.js';
import { recordEvent } from '../services/eventService.js';

// Helper: build WHERE clause based on account type
// - team users  → see ALL team services (shared dashboard)
// - personal    → see only their own services
function buildOwnerFilter(
  req: AuthRequest,
  existingParams: unknown[],
  hasWhereClause = false
): { clause: string; params: unknown[] } {
  const params = [...existingParams];
  const accountType = req.user?.account_type || 'personal';
  const prefix = hasWhereClause ? 'AND' : 'WHERE';

  if (accountType === 'team') {
    params.push('team');
    return { clause: `${prefix} s.account_type = $${params.length}`, params };
  } else {
    params.push(req.user?.id);
    params.push('personal');
    return {
      clause: `${prefix} s.owner_id = $${params.length - 1} AND s.account_type = $${params.length}`,
      params,
    };
  }
}

export const listServices = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { environment } = req.query;
    const params: unknown[] = [];
    let sql = `
      SELECT s.*,
        (SELECT json_build_object('status', hc.status, 'response_time_ms', hc.response_time_ms, 'checked_at', hc.checked_at)
         FROM health_checks hc
         WHERE hc.service_id = s.id
         ORDER BY hc.checked_at DESC LIMIT 1) as latest_health,
        (SELECT json_build_object('version', d.version, 'status', d.status, 'started_at', d.started_at)
         FROM deployments d
         WHERE d.service_id = s.id
         ORDER BY d.started_at DESC LIMIT 1) as latest_deployment
      FROM services s
    `;

    let hasWhere = false;
    if (environment && typeof environment === 'string') {
      params.push(environment);
      sql += ` WHERE s.environment = $${params.length}`;
      hasWhere = true;
    }

    const { clause, params: newParams } = buildOwnerFilter(req, params, hasWhere);
    sql += ` ${clause} ORDER BY s.name ASC`;

    const result = await query(sql, newParams);
    res.json({ success: true, data: result.rows });
  } catch (err) {
    next(err);
  }
};

export const createService = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, description, environment = 'production', health_url, repository, check_interval_seconds = 30 } = req.body;
    const accountType = req.user?.account_type || 'personal';
    const ownerId = req.user?.id;

    if (!name || !health_url) {
      throw new AppError('Service name and health_url are required', 400, 'INVALID_INPUT');
    }
    try { new URL(health_url); } catch {
      throw new AppError('Invalid health_url format. Must be an absolute HTTP/HTTPS URL', 400, 'INVALID_URL');
    }

    const result = await query(
      `INSERT INTO services (name, description, environment, health_url, repository, check_interval_seconds, owner_id, account_type)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING *`,
      [name.trim(), description || null, environment, health_url.trim(), repository || null, check_interval_seconds, ownerId, accountType]
    );

    const service = result.rows[0];
    await recordEvent({
      service_id: service.id,
      type: 'SYSTEM',
      severity: 'info',
      message: `New service registered: ${service.name} (${service.environment}) [${accountType}]`,
      metadata: { serviceId: service.id, healthUrl: service.health_url },
      owner_id: ownerId,
      account_type: accountType,
    });

    res.status(201).json({ success: true, data: service });
  } catch (err) {
    next(err);
  }
};

export const getServiceById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const accountType = req.user?.account_type || 'personal';
    const ownerId = req.user?.id;

    let serviceRes;
    if (accountType === 'team') {
      serviceRes = await query("SELECT * FROM services WHERE id = $1 AND account_type = 'team'", [id]);
    } else {
      serviceRes = await query('SELECT * FROM services WHERE id = $1 AND owner_id = $2', [id, ownerId]);
    }

    if (serviceRes.rows.length === 0) {
      throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
    }

    const [healthRes, deploymentsRes, eventsRes] = await Promise.all([
      query('SELECT * FROM health_checks WHERE service_id = $1 ORDER BY checked_at DESC LIMIT 20', [id]),
      query('SELECT * FROM deployments WHERE service_id = $1 ORDER BY started_at DESC LIMIT 10', [id]),
      query('SELECT * FROM events WHERE service_id = $1 ORDER BY created_at DESC LIMIT 10', [id]),
    ]);

    res.json({
      success: true,
      data: {
        service: serviceRes.rows[0],
        recentHealthChecks: healthRes.rows,
        recentDeployments: deploymentsRes.rows,
        recentEvents: eventsRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const updateService = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description, environment, health_url, repository, check_interval_seconds } = req.body;
    const accountType = req.user?.account_type || 'personal';
    const ownerId = req.user?.id;

    let existing;
    if (accountType === 'team') {
      existing = await query("SELECT * FROM services WHERE id = $1 AND account_type = 'team'", [id]);
    } else {
      existing = await query('SELECT * FROM services WHERE id = $1 AND owner_id = $2', [id, ownerId]);
    }

    if (existing.rows.length === 0) {
      throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
    }

    const current = existing.rows[0];
    const updated = await query(
      `UPDATE services
       SET name = $1, description = $2, environment = $3, health_url = $4,
           repository = $5, check_interval_seconds = $6, updated_at = NOW()
       WHERE id = $7
       RETURNING *`,
      [
        name ?? current.name,
        description !== undefined ? description : current.description,
        environment ?? current.environment,
        health_url ?? current.health_url,
        repository !== undefined ? repository : current.repository,
        check_interval_seconds ?? current.check_interval_seconds,
        id,
      ]
    );

    res.json({ success: true, data: updated.rows[0] });
  } catch (err) {
    next(err);
  }
};

export const deleteService = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const accountType = req.user?.account_type || 'personal';
    const ownerId = req.user?.id;

    let result;
    if (accountType === 'team') {
      // Only admin can delete in team mode
      if (req.user?.role !== 'admin') {
        throw new AppError('Only admins can delete services in team mode', 403, 'FORBIDDEN');
      }
      result = await query("DELETE FROM services WHERE id = $1 AND account_type = 'team' RETURNING name", [id]);
    } else {
      result = await query('DELETE FROM services WHERE id = $1 AND owner_id = $2 RETURNING name', [id, ownerId]);
    }

    if (result.rows.length === 0) {
      throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
    }

    await recordEvent({
      type: 'SYSTEM',
      severity: 'warning',
      message: `Service deleted: ${result.rows[0].name}`,
      owner_id: ownerId,
      account_type: accountType,
    });

    res.json({ success: true, data: { message: 'Service deleted successfully' } });
  } catch (err) {
    next(err);
  }
};
