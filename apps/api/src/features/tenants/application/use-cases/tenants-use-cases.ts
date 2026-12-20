import { getTenantsUseCases } from '../../../../../../../src/server/tenants/tenants-use-cases';

export const getUseCases = (c: { env: Parameters<typeof getTenantsUseCases>[0] }) => getTenantsUseCases(c.env);
