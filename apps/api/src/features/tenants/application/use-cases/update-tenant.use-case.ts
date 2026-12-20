import type { ITenantRepository } from '@tenants/domain/repositories/tenant.repository';
import { CacheKeys, type CacheManager } from '@cache/infrastructure/kv-cache';
import type { Tenant } from '@shared/infrastructure/db/schema';

export class UpdateTenantUseCase {
  constructor(
    private readonly tenantRepository: ITenantRepository,
    private readonly cacheManager: CacheManager
  ) { }

  async execute(id: string, data: Partial<Tenant>): Promise<Tenant | undefined> {
    const tenant = await this.tenantRepository.update(id, data);

    if (tenant) {
      await Promise.all([
        this.cacheManager.delete(CacheKeys.allTenants()),
        this.cacheManager.delete(CacheKeys.tenant(id)),
        this.cacheManager.delete(CacheKeys.tenantBySlug(tenant.slug)),
      ]);
    }

    return tenant;
  }
}
