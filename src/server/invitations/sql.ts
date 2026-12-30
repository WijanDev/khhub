export interface InvitationSqlClient {
  execute: (
    statement: string | { sql: string; args?: unknown[] },
  ) => Promise<{ rows: Array<Record<string, unknown>> }>;
}

export function createD1InvitationClient(db: D1Database): InvitationSqlClient {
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
  };
}
