import { resolveMailLanguage, type MailLanguage } from './mail-language';

export interface LanguageSqlClient {
  execute: (
    statement: string | { sql: string; args?: unknown[] }
  ) => Promise<{ rows: Array<Record<string, unknown>> }>;
}

export async function readRecipientLanguageByEmail(
  client: LanguageSqlClient,
  email: string
): Promise<MailLanguage> {
  const result = await client.execute({
    sql: 'SELECT language FROM user WHERE email = ? LIMIT 1',
    args: [email],
  });
  return resolveMailLanguage(result.rows[0]?.language);
}

export async function readRecipientLanguageById(
  d1: D1Database,
  userId: string
): Promise<MailLanguage> {
  const row = await d1
    .prepare('SELECT language FROM user WHERE id = ? LIMIT 1')
    .bind(userId)
    .first<{
      language: string | null;
    }>();
  return resolveMailLanguage(row?.language);
}
