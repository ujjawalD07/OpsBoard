import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db.js';
import { AppError } from '../middleware/errorHandler.js';
import { recordEvent } from '../services/eventService.js';

export const listServices = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { environment } = req.query;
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
    const params: unknown[] = [];

    if (environment && typeof environment === 'string') {
      sql += ' WHERE s.environment = $1';
      params.push(environment);
    }

    sql += ' ORDER BY s.name ASC';
    const result = await query(sql, params);

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

export const createService = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, description, environment = 'production', health_url, repository, check_interval_seconds = 30 } = req.body;

    if (!name || !health_url) {
      throw new AppError('Service name and health_url are required', 400, 'INVALID_INPUT');
    }

    // Basic URL check
    try {
      new URL(health_url);
    } catch {
      throw new AppError('Invalid health_url format. Must be an absolute HTTP/HTTPS URL', 400, 'INVALID_URL');
    }

    const result = await query(
      `INSERT INTO services (name, description, environment, health_url, repository, check_interval_seconds)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [name.trim(), description || null, environment, health_url.trim(), repository || null, check_interval_seconds]
    );

    const service = result.rows[0];

    await recordEvent({
      service_id: service.id,
      type: 'SYSTEM',
      severity: 'info',
      message: `New service registered: ${service.name} (${service.environment})`,
      metadata: { serviceId: service.id, healthUrl: service.health_url },
    });

    res.status(201).json({
      success: true,
      data: service,
    });
  } catch (err) {
    next(err);
  }
};

export const getServiceById = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const serviceRes = await query('SELECT * FROM services WHERE id = $1', [id]);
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

export const updateService = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { name, description, environment, health_url, repository, check_interval_seconds } = req.body;

    const existing = await query('SELECT * FROM services WHERE id = $1', [id]);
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

    res.json({
      success: true,
      data: updated.rows[0],
    });
  } catch (err) {
    next(err);
  }
};

export const deleteService = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;

    const result = await query('DELETE FROM services WHERE id = $1 RETURNING name', [id]);
    if (result.rows.length === 0) {
      throw new AppError('Service not found', 404, 'SERVICE_NOT_FOUND');
    }

    await recordEvent({
      type: 'SYSTEM',
      severity: 'warning',
      message: `Service deleted: ${result.rows[0].name}`,
    });

    res.json({
      success: true,
      data: { message: 'Service deleted successfully' },
    });
  } catch (err) {
    next(err);
  }
};

