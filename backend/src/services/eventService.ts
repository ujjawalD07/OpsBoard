import { query } from '../config/db.js';
import { EventType, EventSeverity, OperationalEvent } from '../types/index.js';

interface CreateEventParams {
  service_id?: string | null;
  type: EventType;
  severity: EventSeverity;
  message: string;
  metadata?: Record<string, unknown>;
  owner_id?: string | null;
  account_type?: string;
}

export async function recordEvent(params: CreateEventParams): Promise<OperationalEvent> {
  const {
    service_id = null,
    type,
    severity,
    message,
    metadata = {},
    owner_id = null,
    account_type = 'personal',
  } = params;

  console.log(`[Event:${severity.toUpperCase()}] [${type}] ${message}`);

  const res = await query(
    `INSERT INTO events (service_id, type, severity, message, metadata, owner_id, account_type)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [service_id, type, severity, message, JSON.stringify(metadata), owner_id, account_type]
  );

  return res.rows[0];
}
