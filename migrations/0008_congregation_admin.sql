-- Global admin congregation lifecycle.
-- New congregations start inactive. Archive keeps the row.
-- A congregation has at most one coordinator.

PRAGMA foreign_keys = OFF;

CREATE TABLE tenants_new (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  status TEXT DEFAULT 'inactive' CHECK (status IN ('active', 'inactive', 'suspended', 'archived')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

INSERT INTO tenants_new (id, name, slug, status, created_at, updated_at)
SELECT id, name, slug, COALESCE(status, 'inactive'), created_at, updated_at
FROM tenants;

DROP TABLE tenants;

ALTER TABLE tenants_new RENAME TO tenants;

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_tenants_one_coordinator
  ON user_tenants(tenant_id) WHERE role = 'coordinator';

PRAGMA foreign_keys = ON;
