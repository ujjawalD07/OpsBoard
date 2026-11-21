-- Migration 002: Account types (team vs personal) + per-user service ownership

-- Add account_type to users: 'team' | 'personal'
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS account_type VARCHAR(20) DEFAULT 'personal',
  ADD COLUMN IF NOT EXISTS approved     BOOLEAN     DEFAULT TRUE;

-- Add owner tracking to services
ALTER TABLE services
  ADD COLUMN IF NOT EXISTS owner_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS account_type  VARCHAR(20) DEFAULT 'personal';

-- Add owner tracking to deployments
ALTER TABLE deployments
  ADD COLUMN IF NOT EXISTS owner_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS account_type  VARCHAR(20) DEFAULT 'personal';

-- Add owner tracking to events
ALTER TABLE events
  ADD COLUMN IF NOT EXISTS owner_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS account_type  VARCHAR(20) DEFAULT 'personal';

-- Index for fast per-user queries
CREATE INDEX IF NOT EXISTS idx_services_owner    ON services(owner_id, account_type);
CREATE INDEX IF NOT EXISTS idx_deployments_owner ON deployments(owner_id, account_type);
CREATE INDEX IF NOT EXISTS idx_events_owner      ON events(owner_id, account_type);

