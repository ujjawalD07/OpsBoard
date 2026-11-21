import { Response, NextFunction } from 'express';
import { query } from '../config/db.js';
import { AuthRequest } from '../middleware/auth.js';

export const getOverallHealthSummary = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const accountType = req.user?.account_type || 'personal';
    const ownerId = req.user?.id;

    let serviceFilter = '';
    const params: unknown[] = [];

    if (accountType === 'team') {
      serviceFilter = "WHERE s.account_type = 'team'";
    } else {
      params.push(ownerId);
      serviceFilter = "WHERE s.owner_id = $1 AND s.account_type = 'personal'";
    }

    const countsRes = await query(`
      SELECT 
        COUNT(*) as total,
        COUNT(CASE WHEN s.status = 'healthy' THEN 1 END) as healthy,
        COUNT(CASE WHEN s.status = 'warning' THEN 1 END) as warning,
        COUNT(CASE WHEN s.status = 'down' THEN 1 END) as down,
        COUNT(CASE WHEN s.status = 'unknown' THEN 1 END) as unknown
      FROM services s
      ${serviceFilter}
    `, params);

    const latestChecksRes = await query(`
      SELECT hc.*, s.name as service_name
      FROM health_checks hc
      JOIN services s ON hc.service_id = s.id
      ${serviceFilter}
      ORDER BY hc.checked_at DESC
      LIMIT 10
    `, params);

    const counts = countsRes.rows[0];
    const total = parseInt(counts.total, 10);
    const healthy = parseInt(counts.healthy, 10);
    const warning = parseInt(counts.warning, 10);
    const down = parseInt(counts.down, 10);
    const unknown = parseInt(counts.unknown, 10);

    let systemStatus = 'healthy';
    if (total === 0) {
      systemStatus = 'unknown';
    } else if (down > 0) {
      systemStatus = 'critical';
    } else if (warning > 0) {
      systemStatus = 'degraded';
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

export const getServiceHealthHistory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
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
