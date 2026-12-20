import { eq, sql } from 'drizzle-orm';
import type { Database } from '@shared/infrastructure/db';
import { users, userTenants } from '@shared/infrastructure/db/schema';
import type { User, UserTenant } from '@shared/infrastructure/db/schema';
import type { IUserRepository } from '@users/domain/repositories/user.repository';

export class DrizzleUserRepository implements IUserRepository {
    constructor(private readonly db: Database) { }

    async findAll(): Promise<User[]> {
        return this.db.query.users.findMany({
            orderBy: (u, { asc }) => [asc(u.name)],
        });
    }

    async findByIdWithTenants(id: string): Promise<(User & { tenants: { tenant: any; role: string }[] }) | null> {
        const user = await this.db.query.users.findFirst({
            where: eq(users.id, id),
            with: {
                userTenants: {
                    with: {
                        tenant: true,
                    },
                },
            },
        });

        if (!user) return null;

        return {
            ...user,
            tenants: user.userTenants.map((ut) => ({
                tenant: ut.tenant,
                role: ut.role,
            })),
        };
    }

    async update(id: string, data: Partial<User>): Promise<User | undefined> {
        const [user] = await this.db
            .update(users)
            .set({
                ...data,
                updatedAt: new Date(),
            })
            .where(eq(users.id, id))
            .returning();
        return user;
    }

    async delete(id: string): Promise<User | undefined> {
        const [user] = await this.db.delete(users).where(eq(users.id, id)).returning();
        return user;
    }

    async addTenantMembership(userId: string, tenantId: string, role: string): Promise<UserTenant> {
        const [membership] = await this.db
            .insert(userTenants)
            .values({
                userId,
                tenantId,
                role: role as any,
            })
            .returning();
        return membership;
    }

    async updateTenantRole(userId: string, tenantId: string, role: string): Promise<UserTenant | undefined> {
        const [membership] = await this.db
            .update(userTenants)
            .set({
                role: role as any,
                updatedAt: sql`datetime('now')`,
            })
            .where(sql`${userTenants.userId} = ${userId} AND ${userTenants.tenantId} = ${tenantId}`)
            .returning();
        return membership;
    }

    async removeTenantMembership(userId: string, tenantId: string): Promise<UserTenant | undefined> {
        const [membership] = await this.db
            .delete(userTenants)
            .where(sql`${userTenants.userId} = ${userId} AND ${userTenants.tenantId} = ${tenantId}`)
            .returning();
        return membership;
    }
}
