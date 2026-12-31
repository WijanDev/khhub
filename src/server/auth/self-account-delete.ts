import type { CongregationSqlClient } from '../congregations/sql';
import { isGlobalAdminRole } from '../../shared/types/roles';

export async function assertSelfAccountDelete(
  client: CongregationSqlClient,
  user: { id: string; role?: string | null },
): Promise<void> {
  const coordinator = await client.execute({
    sql: `SELECT tenant_id FROM user_tenants WHERE user_id = ? AND role = 'coordinator' LIMIT 1`,
    args: [user.id],
  });
  if (coordinator.rows[0]?.tenant_id) {
    throw new Error('Replace the coordinator before deleting this account');
  }

  const stored = await client.execute({
    sql: `SELECT role FROM user WHERE id = ? LIMIT 1`,
    args: [user.id],
  });
  const role = typeof stored.rows[0]?.role === 'string' ? stored.rows[0].role : user.role;
  if (!isGlobalAdminRole(role)) {
    return;
  }

  const admins = await client.execute({
    sql: `SELECT COUNT(*) AS count FROM user WHERE role = 'admin'`,
  });
  const count = Number(admins.rows[0]?.count ?? 0);
  if (count <= 1) {
    throw new Error('The last global admin cannot delete their account');
  }
}
