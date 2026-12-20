export type { Env, AuthSession } from '../../../../../src/server/env';
export type {
  Tenant,
  NewTenant,
  TenantConnection,
  NewTenantConnection,
  User,
  NewUser,
  UserTenant,
  NewUserTenant,
  Session,
  NewSession,
  Account,
  NewAccount,
  Verification,
  NewVerification,
} from '../../../../../src/server/db/schema';

export interface Variables {
  userId?: string;
  tenantId?: string;
  session?: import('../../../../../src/server/env').AuthSession;
}
