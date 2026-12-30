import { eq, sql } from 'drizzle-orm';
import { tenants, tenantConnections } from '../../../db/schema';
import type { ITenantRepository } from '../../domain/repositories/tenant.repository';
import type { Tenant, TenantConnection } from '../../../db/schema';
import type { Database } from '../../../db';
import {
    decryptConnectionString,
    encryptConnectionString,
} from '../connection-secret';

export class DrizzleTenantRepository implements ITenantRepository {
    constructor(
        private readonly db: Database,
        private readonly connectionSecret?: string,
    ) { }

    private async protectConnectionString(connectionString: string): Promise<string> {
        if (!this.connectionSecret) {
            return connectionString;
        }
        return encryptConnectionString(connectionString, this.connectionSecret);
    }

    private async revealConnection<T extends { connectionString: string }>(
        connection: T,
    ): Promise<T> {
        if (!this.connectionSecret) {
            return connection;
        }
        return {
            ...connection,
            connectionString: await decryptConnectionString(
                connection.connectionString,
                this.connectionSecret,
            ),
        };
    }

    private async revealTenant(tenant: Tenant | undefined): Promise<Tenant | undefined> {
        if (!tenant) {
            return tenant;
        }

        const connections = (tenant as Tenant & { connections?: TenantConnection[] }).connections;
        if (!connections) {
            return tenant;
        }

        return {
            ...tenant,
            connections: await Promise.all(connections.map((connection) => this.revealConnection(connection))),
        } as Tenant;
    }

    async findAll(): Promise<Tenant[]> {
        return this.db.query.tenants.findMany({
            orderBy: (t, { asc }) => [asc(t.name)],
        });
    }

    async findById(id: string): Promise<Tenant | undefined> {
        const tenant = await this.db.query.tenants.findFirst({
            where: eq(tenants.id, id),
            with: {
                connections: {
                    orderBy: (conn: any, { desc, asc }: any) => [desc(conn.isPrimary), asc(conn.name)],
                },
            },
        });
        return this.revealTenant(tenant as Tenant | undefined);
    }

    async findBySlug(slug: string): Promise<Tenant | undefined> {
        return this.db.query.tenants.findFirst({
            where: eq(tenants.slug, slug),
        });
    }

    async create(data: { name: string; slug: string }): Promise<Tenant> {
        const [tenant] = await this.db.insert(tenants).values({ ...data, status: 'inactive' }).returning();
        return tenant;
    }

    async update(id: string, data: Partial<Tenant>): Promise<Tenant | undefined> {
        const updateData: any = {
            ...data,
            updatedAt: sql`datetime('now')`,
        };

        // Remove undefined values
        Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key]);

        const [tenant] = await this.db
            .update(tenants)
            .set(updateData)
            .where(eq(tenants.id, id))
            .returning();

        return tenant;
    }

    async delete(id: string): Promise<Tenant | undefined> {
        const [tenant] = await this.db.delete(tenants).where(eq(tenants.id, id)).returning();
        return tenant;
    }

    // Connections
    async findConnections(tenantId: string): Promise<TenantConnection[]> {
        const connections = await this.db.query.tenantConnections.findMany({
            where: eq(tenantConnections.tenantId, tenantId),
            orderBy: (conn, { desc, asc }) => [desc(conn.isPrimary), asc(conn.name)],
        });
        return Promise.all(connections.map((connection) => this.revealConnection(connection)));
    }

    async createConnection(data: {
        tenantId: string;
        name: string;
        dbType: string;
        connectionString: string;
        isPrimary: boolean;
    }): Promise<TenantConnection> {
        const [connection] = await this.db
            .insert(tenantConnections)
            .values({
                tenantId: data.tenantId,
                name: data.name,
                dbType: data.dbType as any,
                connectionString: await this.protectConnectionString(data.connectionString),
                isPrimary: data.isPrimary,
            })
            .returning();
        return this.revealConnection(connection);
    }

    async updateConnection(id: string, data: Partial<TenantConnection>): Promise<TenantConnection | undefined> {
        const updateData: any = {
            ...data,
            updatedAt: sql`datetime('now')`,
        };

        Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key]);

        if (typeof updateData.connectionString === 'string') {
            updateData.connectionString = await this.protectConnectionString(updateData.connectionString);
        }

        const [connection] = await this.db
            .update(tenantConnections)
            .set(updateData)
            .where(eq(tenantConnections.id, id))
            .returning();

        return connection ? this.revealConnection(connection) : connection;
    }

    async deleteConnection(id: string): Promise<TenantConnection | undefined> {
        const [connection] = await this.db
            .delete(tenantConnections)
            .where(eq(tenantConnections.id, id))
            .returning();
        return connection ? this.revealConnection(connection) : connection;
    }

    async unsetPrimaryConnections(tenantId: string): Promise<void> {
        await this.db
            .update(tenantConnections)
            .set({ isPrimary: false })
            .where(eq(tenantConnections.tenantId, tenantId));
    }
}
