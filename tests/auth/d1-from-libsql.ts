import type { Client, InValue } from '@libsql/client';

type D1Meta = {
  duration: number;
  changes: number;
  last_row_id: number;
  changed_db: boolean;
  size_after: number;
  rows_read: number;
  rows_written: number;
};

function emptyMeta(): D1Meta {
  return {
    duration: 0,
    changes: 0,
    last_row_id: 0,
    changed_db: false,
    size_after: 0,
    rows_read: 0,
    rows_written: 0,
  };
}

function asInValues(values: unknown[]): InValue[] {
  return values as InValue[];
}

class LibsqlD1PreparedStatement {
  constructor(
    private readonly client: Client,
    private readonly sql: string,
    private readonly params: unknown[] = []
  ) {}

  bind(...values: unknown[]): LibsqlD1PreparedStatement {
    return new LibsqlD1PreparedStatement(this.client, this.sql, values);
  }

  async all<T = Record<string, unknown>>(): Promise<{ results: T[]; success: true; meta: D1Meta }> {
    const result = await this.client.execute({
      sql: this.sql,
      args: asInValues(this.params),
    });
    return {
      results: result.rows as T[],
      success: true,
      meta: emptyMeta(),
    };
  }

  async run(): Promise<{ success: true; meta: D1Meta }> {
    const result = await this.client.execute({
      sql: this.sql,
      args: asInValues(this.params),
    });
    return {
      success: true,
      meta: {
        ...emptyMeta(),
        changes: result.rowsAffected,
      },
    };
  }

  async first<T = Record<string, unknown>>(column?: string): Promise<T | null> {
    const { results } = await this.all<Record<string, unknown>>();
    const row = results[0];
    if (!row) {
      return null;
    }
    if (column) {
      return (row[column] as T) ?? null;
    }
    return row as T;
  }

  async raw<T = unknown[]>(): Promise<T[]> {
    const result = await this.client.execute({
      sql: this.sql,
      args: asInValues(this.params),
    });
    return result.rows.map((row) => Object.values(row)) as T[];
  }
}

export function createD1FromLibsql(client: Client): D1Database {
  return {
    prepare(query: string) {
      return new LibsqlD1PreparedStatement(client, query);
    },
    async batch(statements: LibsqlD1PreparedStatement[]) {
      const results = [];
      for (const statement of statements) {
        results.push(await statement.all());
      }
      return results;
    },
    async exec(query: string) {
      await client.executeMultiple(query);
      return { count: 0, duration: 0 };
    },
    async dump() {
      return new ArrayBuffer(0);
    },
  } as unknown as D1Database;
}
