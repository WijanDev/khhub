-- Congregation publisher records. Each module owns its tables.
-- A publisher belongs to one congregation. A login link is optional.
-- Hard delete is out of scope; maintainers mark a publisher inactive.

CREATE TABLE publishers (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  notes TEXT,
  linked_user_id TEXT REFERENCES user(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE INDEX idx_publishers_tenant ON publishers(tenant_id);

CREATE UNIQUE INDEX idx_publishers_linked_user
  ON publishers(linked_user_id)
  WHERE linked_user_id IS NOT NULL;
