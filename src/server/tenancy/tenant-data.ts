export type TenantSqlStatement = string | { sql: string; args?: unknown[] };

export interface TenantSqlClient {
  execute: (
    statement: TenantSqlStatement,
  ) => Promise<{ rows: Array<Record<string, unknown>> }>;
  batch?: (statements: TenantSqlStatement[]) => Promise<void>;
}

export interface TenantScopedData extends TenantSqlClient {
  tenantId: string;
}

const TENANT_ID_FILTER = /\b(?:\w+\.)?tenant_id\s*=\s*\?/i;
const TENANT_ID_COLUMN = /\btenant_id\b/i;

export function requireTenantId(tenantId: string): string {
  const scoped = tenantId.trim();
  if (!scoped) {
    throw new Error('Tenant is required');
  }
  return scoped;
}

export function createTenantScopedData(
  client: TenantSqlClient,
  tenantId: string,
): TenantScopedData {
  const scopedTenantId = requireTenantId(tenantId);

  const scoped: TenantScopedData = {
    tenantId: scopedTenantId,
    async execute(statement) {
      assertTenantScopedStatement(statement, scopedTenantId);
      return client.execute(statement);
    },
  };

  if (client.batch) {
    scoped.batch = async (statements) => {
      for (const statement of statements) {
        assertTenantScopedStatement(statement, scopedTenantId);
      }
      await client.batch?.(statements);
    };
  }

  return scoped;
}

export function createTenantCongregationFilesPrefix(tenantId: string): string {
  return `tenants/${requireTenantId(tenantId)}/files`;
}

export function createTenantCongregationFileKey(tenantId: string, filename: string): string {
  const scopedTenantId = requireTenantId(tenantId);
  const safeName = filename.trim();
  if (
    !safeName ||
    safeName.includes('..') ||
    safeName.includes('/') ||
    safeName.includes('\\') ||
    safeName.startsWith('/')
  ) {
    throw new Error('Congregation file name is invalid');
  }
  return `${createTenantCongregationFilesPrefix(scopedTenantId)}/${safeName}`;
}

export function assertTenantCongregationFileKey(tenantId: string, key: string): boolean {
  const prefix = `${createTenantCongregationFilesPrefix(tenantId)}/`;
  return Boolean(key) && !key.includes('..') && !key.startsWith('/') && key.startsWith(prefix) && key.length > prefix.length;
}

function assertTenantScopedStatement(statement: TenantSqlStatement, tenantId: string): void {
  const sql = typeof statement === 'string' ? statement : statement.sql;
  const args = typeof statement === 'string' ? [] : (statement.args ?? []);
  const normalized = sql.replace(/\s+/g, ' ').trim();

  if (!normalized || normalized.includes(';')) {
    throw new Error('Congregation query must stay on one tenant-scoped statement');
  }
  if (/^insert\b/i.test(normalized)) {
    if (!TENANT_ID_COLUMN.test(normalized)) {
      throw new Error('Congregation query must filter by tenant_id');
    }
  } else if (!TENANT_ID_FILTER.test(normalized)) {
    throw new Error('Congregation query must filter by tenant_id');
  }

  if (!args.map((value) => String(value)).includes(tenantId)) {
    throw new Error('Congregation query must bind the scoped tenant');
  }
}
