export type CongregationSqlStatement = string | { sql: string; args?: unknown[] };

export interface CongregationSqlClient {
  execute: (
    statement: CongregationSqlStatement,
  ) => Promise<{ rows: Array<Record<string, unknown>> }>;
  batch?: (statements: CongregationSqlStatement[]) => Promise<void>;
}

export function createD1CongregationClient(db: D1Database): CongregationSqlClient {
  return {
    async execute(statement) {
      if (typeof statement === 'string') {
        const result = await db.prepare(statement).all();
        return { rows: (result.results ?? []) as Array<Record<string, unknown>> };
      }

      const prepared = db.prepare(statement.sql);
      const bound = statement.args?.length ? prepared.bind(...statement.args) : prepared;
      const result = await bound.all();
      return { rows: (result.results ?? []) as Array<Record<string, unknown>> };
    },
    async batch(statements) {
      await db.batch(
        statements.map((statement) => {
          if (typeof statement === 'string') {
            return db.prepare(statement);
          }
          const prepared = db.prepare(statement.sql);
          return statement.args?.length ? prepared.bind(...statement.args) : prepared;
        }),
      );
    },
  };
}
