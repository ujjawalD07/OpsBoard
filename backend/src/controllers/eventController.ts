import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db.js';

export const getEvents = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { severity, type, service_id, limit = '50' } = req.query;

    let sql = `
      SELECT e.*, s.name as service_name
      FROM events e
      LEFT JOIN services s ON e.service_id = s.id
    `;
    const params: unknown[] = [];
    const conditions: string[] = [];

    if (severity && typeof severity === 'string') {
      params.push(severity);
      conditions.push(`e.severity = $${params.length}`);
    }

    if (type && typeof type === 'string') {
      params.push(type);
      conditions.push(`e.type = $${params.length}`);
    }

    if (service_id && typeof service_id === 'string') {
      params.push(service_id);
      conditions.push(`e.service_id = $${params.length}`);
    }

    if (conditions.length > 0) {
      sql += ' WHERE ' + conditions.join(' AND ');
    }

    params.push(parseInt(limit as string, 10) || 50);
    sql += ` ORDER BY e.created_at DESC LIMIT $${params.length}`;

    const result = await query(sql, params);

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

