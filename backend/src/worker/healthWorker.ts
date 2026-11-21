import axios from 'axios';
import { query } from '../config/db.js';
import { config } from '../config/env.js';
import { recordEvent } from '../services/eventService.js';
import { HealthCheckStatus, Service, ServiceStatus } from '../types/index.js';

interface CheckResult {
  status: HealthCheckStatus;
  responseTimeMs: number;
  statusCode: number | null;
  errorMessage: string | null;
}

async function probeService(service: Service): Promise<CheckResult> {
  const start = Date.now();
  try {
    const res = await axios.get(service.health_url, {
      timeout: config.worker.timeoutMs,
      validateStatus: () => true, // capture all status codes without throwing
    });
    const responseTimeMs = Date.now() - start;
    const statusCode = res.status;

    let status: HealthCheckStatus = 'healthy';
    if (statusCode >= 200 && statusCode < 300) {
      if (responseTimeMs > config.worker.warningThresholdMs) {
        status = 'warning';
      } else {
        status = 'healthy';
      }
    } else {
      status = 'down';
    }

    return {
      status,
      responseTimeMs,
      statusCode,
      errorMessage: statusCode >= 400 ? `HTTP status ${statusCode}` : null,
    };
  } catch (err: unknown) {
    const responseTimeMs = Date.now() - start;
    const error = err as Error;
    return {
      status: 'down',
      responseTimeMs,
      statusCode: null,
      errorMessage: error.message || 'Connection refused or timeout',
    };
  }
}

async function performHealthChecks(): Promise<void> {
  try {
    const servicesRes = await query('SELECT * FROM services');
    const services: Service[] = servicesRes.rows;

    if (services.length === 0) {
      return;
    }

    console.log(`[Worker] Running health checks across ${services.length} registered service(s)...`);

    for (const service of services) {
      const result = await probeService(service);

      // Record in health_checks history
      await query(
        `INSERT INTO health_checks (service_id, status, response_time_ms, status_code, error_message)
         VALUES ($1, $2, $3, $4, $5)`,
        [service.id, result.status, result.responseTimeMs, result.statusCode, result.errorMessage]
      );

      const previousStatus = service.status;
      const newStatus: ServiceStatus = result.status;

      // Update service status in DB
      await query('UPDATE services SET status = $1, updated_at = NOW() WHERE id = $2', [newStatus, service.id]);

      // Detect state transitions and create operational events
      const serviceOwnerId = (service as any).owner_id || null;
      const serviceAccountType = (service as any).account_type || 'personal';

      if (previousStatus === 'down' && newStatus === 'healthy') {
        await recordEvent({
          service_id: service.id,
          type: 'HEALTH_RECOVERY',
          severity: 'info',
          message: `Service '${service.name}' recovered to HEALTHY (${result.responseTimeMs}ms)`,
          metadata: {
            previousStatus,
            newStatus,
            responseTimeMs: result.responseTimeMs,
          },
          owner_id: serviceOwnerId,
          account_type: serviceAccountType,
        });
      } else if (previousStatus !== 'down' && newStatus === 'down') {
        await recordEvent({
          service_id: service.id,
          type: 'HEALTH_FAILURE',
          severity: 'critical',
          message: `Service '${service.name}' is DOWN: ${result.errorMessage || 'Health probe failed'}`,
          metadata: {
            previousStatus,
            newStatus,
            statusCode: result.statusCode,
            errorMessage: result.errorMessage,
          },
          owner_id: serviceOwnerId,
          account_type: serviceAccountType,
        });
      } else if (previousStatus === 'healthy' && newStatus === 'warning') {
        await recordEvent({
          service_id: service.id,
          type: 'HEALTH_FAILURE',
          severity: 'warning',
          message: `Service '${service.name}' degraded latency warning: ${result.responseTimeMs}ms`,
          metadata: { responseTimeMs: result.responseTimeMs },
          owner_id: serviceOwnerId,
          account_type: serviceAccountType,
        });
      }
    }
  } catch (error) {
    console.error('[Worker] Error during health check cycle:', error);
  }
}

let isRunning = true;

async function startWorkerLoop(): Promise<void> {
  console.log(
    `[Worker] Health monitoring worker started (Interval: ${config.worker.defaultIntervalSeconds}s, Timeout: ${config.worker.timeoutMs}ms)`
  );

  while (isRunning) {
    await performHealthChecks();
    // Sleep for configured interval
    await new Promise((resolve) => setTimeout(resolve, config.worker.defaultIntervalSeconds * 1000));
  }
}

process.on('SIGINT', () => {
  console.log('[Worker] Gracefully stopping...');
  isRunning = false;
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('[Worker] Gracefully stopping...');
  isRunning = false;
  process.exit(0);
});

startWorkerLoop().catch((err) => {
  console.error('[Worker] Fatal worker error:', err);
  process.exit(1);
});

