import { sqlText } from '../sql-text';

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

const TENANT_ID_FILTER = /\b(?:\w+\.)?tenant_id\s*=\s*\?/gi;
const WIDENING_SQL = /\b(?:or|union)\b|--|\/\*/i;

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

  if (!normalized || normalized.includes(';') || WIDENING_SQL.test(normalized)) {
    throw new Error('Congregation query must stay on one tenant-scoped statement');
  }

  if (/^insert\b/i.test(normalized)) {
    assertInsertBindsScopedTenant(normalized, args, tenantId);
    return;
  }

  assertFilterBindsScopedTenant(normalized, args, tenantId);
}

function assertFilterBindsScopedTenant(
  sql: string,
  args: unknown[],
  tenantId: string,
): void {
  const matches = [...sql.matchAll(TENANT_ID_FILTER)];
  if (matches.length === 0) {
    throw new Error('Congregation query must filter by tenant_id');
  }

  for (const match of matches) {
    const placeholderIndex = countPlaceholders(sql.slice(0, match.index + match[0].length)) - 1;
    if (sqlText(args[placeholderIndex]) !== tenantId) {
      throw new Error('Congregation query must bind the scoped tenant');
    }
  }
}

function assertInsertBindsScopedTenant(
  sql: string,
  args: unknown[],
  tenantId: string,
): void {
  const parsed = sql.match(
    /^insert\s+into\s+\w+\s*\(([^)]+)\)\s*values\s*\((.+)\)$/i,
  );
  if (!parsed) {
    throw new Error('Congregation query must filter by tenant_id');
  }

  const columns = parsed[1].split(',').map((column) => column.trim().toLowerCase());
  const values = splitSqlList(parsed[2]);
  const tenantColumn = columns.indexOf('tenant_id');
  if (tenantColumn < 0 || tenantColumn >= values.length) {
    throw new Error('Congregation query must filter by tenant_id');
  }

  const tenantValue = values[tenantColumn].trim();
  if (tenantValue === '?') {
    const placeholderIndex = values
      .slice(0, tenantColumn + 1)
      .reduce((count, value) => count + countPlaceholders(value), 0) - 1;
    if (sqlText(args[placeholderIndex]) !== tenantId) {
      throw new Error('Congregation query must bind the scoped tenant');
    }
    return;
  }

  const literal = tenantValue.replace(/^'|'$/g, '');
  if (literal !== tenantId) {
    throw new Error('Congregation query must bind the scoped tenant');
  }
}

function countPlaceholders(sql: string): number {
  return (sql.match(/\?/g) ?? []).length;
}

function splitSqlList(list: string): string[] {
  const parts: string[] = [];
  let current = '';
  let depth = 0;
  let quote: string | null = null;

  for (const char of list) {
    if (quote) {
      current += char;
      if (char === quote) {
        quote = null;
      }
      continue;
    }
    if (char === "'" || char === '"') {
      quote = char;
      current += char;
      continue;
    }
    if (char === '(') {
      depth += 1;
      current += char;
      continue;
    }
    if (char === ')') {
      depth -= 1;
      current += char;
      continue;
    }
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }

  if (current.trim()) {
    parts.push(current.trim());
  }
  return parts;
}
