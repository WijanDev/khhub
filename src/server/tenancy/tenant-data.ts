import { sqlText } from '../sql-text';

export type TenantSqlStatement = string | { sql: string; args?: unknown[] };

export interface TenantSqlClient {
  execute: (
    statement: TenantSqlStatement,
  ) => Promise<{ rows: Array<Record<string, unknown>> }>;
  batch?: (statements: TenantSqlStatement[]) => Promise<void>;
}

export type TenantSqlValue =
  | string
  | number
  | boolean
  | null
  | { now: true }
  | { nowPlus: string };

export interface TenantSelectInput {
  table: string;
  columns: string[];
  where?: Record<string, TenantSqlValue>;
  joinUser?: boolean;
  orderByUserName?: boolean;
  limit?: number;
}

export interface TenantInsertInput {
  table: string;
  values: Record<string, TenantSqlValue>;
}

export interface TenantUpdateInput {
  table: string;
  set: Record<string, TenantSqlValue>;
  where?: Record<string, TenantSqlValue>;
}

export interface TenantScopedData {
  tenantId: string;
  select: (input: TenantSelectInput) => Promise<{ rows: Array<Record<string, unknown>> }>;
  insert: (input: TenantInsertInput) => Promise<void>;
  update: (input: TenantUpdateInput) => Promise<void>;
  batchUpdate: (inputs: TenantUpdateInput[]) => Promise<void>;
}

const IDENTIFIER = /^[a-z_][a-z0-9_]*$/i;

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

  return {
    tenantId: scopedTenantId,
    async select(input) {
      const statement = buildSelect(input, scopedTenantId);
      const result = await client.execute(statement);
      assertRowsStayOnTenant(result.rows, scopedTenantId);
      return result;
    },
    async insert(input) {
      await client.execute(buildInsert(input, scopedTenantId));
    },
    async update(input) {
      await client.execute(buildUpdate(input, scopedTenantId));
    },
    async batchUpdate(inputs) {
      const statements = inputs.map((input) => buildUpdate(input, scopedTenantId));
      if (client.batch) {
        await client.batch(statements);
        return;
      }
      for (const statement of statements) {
        await client.execute(statement);
      }
    },
  };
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

function buildSelect(input: TenantSelectInput, tenantId: string): { sql: string; args: unknown[] } {
  const table = requireIdentifier(input.table);
  if (input.columns.length === 0) {
    throw new Error('Congregation query must name columns');
  }
  const columns = input.columns.map((column) =>
    input.joinUser ? `${table}.${requireIdentifier(column)}` : requireIdentifier(column),
  );
  if (input.joinUser) {
    columns.push('user.name', 'user.email');
  }

  const args: unknown[] = [tenantId];
  const where = [`${input.joinUser ? `${table}.` : ''}tenant_id = ?`];
  appendWhere(where, args, input.where, input.joinUser ? table : undefined);

  let sql = `SELECT ${columns.join(', ')} FROM ${table}`;
  if (input.joinUser) {
    if (table !== 'user_tenants') {
      throw new Error('Congregation query must stay on one tenant-scoped statement');
    }
    sql += ` JOIN user ON user.id = ${table}.user_id`;
  }
  sql += ` WHERE ${where.join(' AND ')}`;
  if (input.orderByUserName) {
    sql += ' ORDER BY user.name';
  }
  if (input.limit !== undefined) {
    if (!Number.isInteger(input.limit) || input.limit < 1) {
      throw new Error('Congregation query must stay on one tenant-scoped statement');
    }
    sql += ` LIMIT ${input.limit}`;
  }
  return { sql, args };
}

function buildInsert(input: TenantInsertInput, tenantId: string): { sql: string; args: unknown[] } {
  const table = requireIdentifier(input.table);
  if ('tenant_id' in input.values && sqlText(input.values.tenant_id) !== tenantId) {
    throw new Error('Congregation query must bind the scoped tenant');
  }

  const values: Record<string, TenantSqlValue> = { ...input.values, tenant_id: tenantId };
  const columns = Object.keys(values).map(requireIdentifier);
  const args: unknown[] = [];
  const placeholders = columns.map((column) => sqlValue(values[column] ?? null, args));
  return {
    sql: `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders.join(', ')})`,
    args,
  };
}

function buildUpdate(input: TenantUpdateInput, tenantId: string): { sql: string; args: unknown[] } {
  const table = requireIdentifier(input.table);
  if ('tenant_id' in input.set) {
    throw new Error('Congregation query must bind the scoped tenant');
  }
  const setColumns = Object.keys(input.set);
  if (setColumns.length === 0) {
    throw new Error('Congregation query must stay on one tenant-scoped statement');
  }

  const args: unknown[] = [];
  const assignments = setColumns.map(
    (column) => `${requireIdentifier(column)} = ${sqlValue(input.set[column], args)}`,
  );
  const where = ['tenant_id = ?'];
  args.push(tenantId);
  appendWhere(where, args, input.where);
  return {
    sql: `UPDATE ${table} SET ${assignments.join(', ')} WHERE ${where.join(' AND ')}`,
    args,
  };
}

function appendWhere(
  where: string[],
  args: unknown[],
  filters: Record<string, TenantSqlValue> | undefined,
  table?: string,
): void {
  if (!filters) {
    return;
  }
  for (const [column, value] of Object.entries(filters)) {
    if (column === 'tenant_id') {
      throw new Error('Congregation query must bind the scoped tenant');
    }
    const name = requireIdentifier(column);
    where.push(`${table ? `${table}.` : ''}${name} = ${sqlValue(value, args)}`);
  }
}

function sqlValue(value: TenantSqlValue, args: unknown[]): string {
  if (value && typeof value === 'object' && 'now' in value) {
    return `datetime('now')`;
  }
  if (value && typeof value === 'object' && 'nowPlus' in value) {
    args.push(value.nowPlus);
    return `datetime('now', ?)`;
  }
  args.push(value);
  return '?';
}

function requireIdentifier(name: string): string {
  if (!IDENTIFIER.test(name)) {
    throw new Error('Congregation query must stay on one tenant-scoped statement');
  }
  return name;
}

function assertRowsStayOnTenant(
  rows: Array<Record<string, unknown>>,
  tenantId: string,
): void {
  for (const row of rows) {
    if ('tenant_id' in row && sqlText(row.tenant_id) !== tenantId) {
      throw new Error('Congregation query must bind the scoped tenant');
    }
  }
}
