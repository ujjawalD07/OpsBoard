import { Request, Response, NextFunction } from 'express';
import { query } from '../config/db.js';

export const getOverallHealthSummary = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const countsRes = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN status = 'healthy' THEN 1 END) as healthy,
        COUNT(CASE WHEN status = 'warning' THEN 1 END) as warning,
        COUNT(CASE WHEN status = 'down' THEN 1 END) as down,
        COUNT(CASE WHEN status = 'unknown' THEN 1 END) as unknown
      FROM services
    `);

    const latestChecksRes = await query(`
      SELECT hc.*, s.name as service_name
      FROM health_checks hc
      JOIN services s ON hc.service_id = s.id
      ORDER BY hc.checked_at DESC
      LIMIT 10
    `);

    const counts = countsRes.rows[0];
    const total = parseInt(counts.total, 10);
    const healthy = parseInt(counts.healthy, 10);
    const warning = parseInt(counts.warning, 10);
    const down = parseInt(counts.down, 10);
    const unknown = parseInt(counts.unknown, 10);

    let systemStatus = 'healthy';
    if (down > 0) {
      systemStatus = 'critical';
    } else if (warning > 0) {
      systemStatus = 'degraded';
    } else if (total === 0) {
      systemStatus = 'unknown';
    }

    res.json({
      success: true,
      data: {
        systemStatus,
        summary: {
          total,
          healthy,
          warning,
          down,
          unknown,
        },
        recentChecks: latestChecksRes.rows,
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getServiceHealthHistory = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { limit = '50' } = req.query;

    const result = await query(
      `SELECT * FROM health_checks 
       WHERE service_id = $1 
       ORDER BY checked_at DESC 
       LIMIT $2`,
      [id, parseInt(limit as string, 10) || 50]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (err) {
    next(err);
  }
};

