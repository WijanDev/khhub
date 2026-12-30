-- Migration: store the tenant management membership role as coordinator.
-- Global user.role stays user | admin. Existing membership admin rows become coordinator.
-- Spanish display name coordinador is not a stored identifier.

PRAGMA defer_foreign_keys = on;

CREATE TABLE user_tenants_new (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'coordinator', 'member', 'viewer')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

INSERT INTO user_tenants_new (id, user_id, tenant_id, role, created_at, updated_at)
SELECT
  id,
  user_id,
  tenant_id,
  CASE WHEN role IN ('admin', 'coordinador') THEN 'coordinator' ELSE role END,
  created_at,
  updated_at
FROM user_tenants;

DROP TABLE user_tenants;

ALTER TABLE user_tenants_new RENAME TO user_tenants;

CREATE INDEX idx_user_tenants_user ON user_tenants(user_id);
CREATE INDEX idx_user_tenants_tenant ON user_tenants(tenant_id);
