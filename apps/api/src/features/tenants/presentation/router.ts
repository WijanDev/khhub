import { Hono } from 'hono';
import type { Env, Variables } from '@shared/domain/types';
import { validateJson, IdParamSchema, IdConnectionParamSchema, validateParam } from '@shared/infrastructure/http/middleware/validation';
import { CreateTenantSchema, UpdateTenantSchema, CreateConnectionSchema, UpdateConnectionSchema } from '@khhub/shared';
import type { TenantConnection } from '@shared/infrastructure/db/schema';
import { getUseCases } from '@/features/tenants/application/use-cases/tenants-use-cases';

const tenantsRoutes = new Hono<{ Bindings: Env; Variables: Variables }>();

// Routes
tenantsRoutes
    .get('/', async (c) => {
        try {
            const useCases = getUseCases(c);
            const tenants = await useCases.getAllTenants.execute();
            return c.json({ tenants });
        } catch (error) {
            console.error('Error fetching tenants:', error);
            return c.json({ error: 'Failed to fetch tenants' }, 500);
        }
    })
    .get('/:id', async (c) => {
        const id = c.req.param('id');
        try {
            const useCases = getUseCases(c);
            const tenant = await useCases.getTenantById.execute(id);
            if (!tenant) {
                return c.json({ error: 'Tenant not found' }, 404);
            }
            return c.json({ tenant });
        } catch (error) {
            console.error('Error fetching tenant:', error);
            return c.json({ error: 'Failed to fetch tenant' }, 500);
        }
    })
    .post('/', validateJson(CreateTenantSchema), async (c) => {
        const data = c.req.valid('json');
        try {
            const useCases = getUseCases(c);
            const tenant = await useCases.createTenant.execute(data);
            return c.json({ message: 'Tenant created', tenant }, 201);
        } catch (error) {
            console.error('Error creating tenant:', error);
            return c.json({ error: 'Failed to create tenant' }, 500);
        }
    })
    .put('/:id', validateParam(IdParamSchema), validateJson(UpdateTenantSchema), async (c) => {
        const { id } = c.req.valid('param');
        const data = c.req.valid('json');
        try {
            const useCases = getUseCases(c);
            const tenant = await useCases.updateTenant.execute(id, data);

            if (!tenant) {
                return c.json({ error: 'Tenant not found' }, 404);
            }

            return c.json({ message: 'Tenant updated', tenant });
        } catch (error) {
            console.error('Error updating tenant:', error);
            return c.json({ error: 'Failed to update tenant' }, 500);
        }
    })
    .delete('/:id', async (c) => {
        const id = c.req.param('id');
        try {
            const useCases = getUseCases(c);
            const tenant = await useCases.deleteTenant.execute(id);

            if (!tenant) {
                return c.json({ error: 'Tenant not found' }, 404);
            }

            return c.json({ message: 'Tenant deleted', tenant });
        } catch (error) {
            console.error('Error deleting tenant:', error);
            return c.json({ error: 'Failed to delete tenant' }, 500);
        }
    })
    .get('/:id/connections', async (c) => {
        const id = c.req.param('id');
        try {
            const useCases = getUseCases(c);
            const connections = await useCases.getConnections.execute(id);
            return c.json({ connections });
        } catch (error) {
            console.error('Error fetching connections:', error);
            return c.json({ error: 'Failed to fetch connections' }, 500);
        }
    })
    .post('/:id/connections', validateParam(IdParamSchema), validateJson(CreateConnectionSchema), async (c) => {
        const { id: tenantId } = c.req.valid('param');
        const { name, db_type, connection_string, is_primary } = c.req.valid('json');
        try {
            const useCases = getUseCases(c);
            const connection = await useCases.createConnection.execute({
                tenantId,
                name,
                dbType: db_type,
                connectionString: connection_string,
                isPrimary: is_primary || false,
            });
            return c.json({ message: 'Connection added', connection }, 201);
        } catch (error) {
            console.error('Error adding connection:', error);
            return c.json({ error: 'Failed to add connection' }, 500);
        }
    })
    .put('/:id/connections/:connectionId', validateParam(IdConnectionParamSchema), validateJson(UpdateConnectionSchema), async (c) => {
        const { id: tenantId, connectionId } = c.req.valid('param');
        const { name, connection_string, is_primary, status } = c.req.valid('json');

        const data: Partial<TenantConnection> = {};
        if (name) data.name = name;
        if (connection_string) data.connectionString = connection_string;
        if (is_primary !== undefined) data.isPrimary = is_primary;
        if (status) data.status = status;

        try {
            const useCases = getUseCases(c);
            const connection = await useCases.updateConnection.execute(tenantId, connectionId, data);

            if (!connection) {
                return c.json({ error: 'Connection not found' }, 404);
            }

            return c.json({ message: 'Connection updated', connection });
        } catch (error) {
            console.error('Error updating connection:', error);
            return c.json({ error: 'Failed to update connection' }, 500);
        }
    })
    .delete('/:id/connections/:connectionId', async (c) => {
        const connectionId = c.req.param('connectionId');
        const tenantId = c.req.param('id');
        try {
            const useCases = getUseCases(c);
            const connection = await useCases.deleteConnection.execute(tenantId, connectionId);

            if (!connection) {
                return c.json({ error: 'Connection not found' }, 404);
            }

            return c.json({ message: 'Connection deleted', connection });
        } catch (error) {
            console.error('Error deleting connection:', error);
            return c.json({ error: 'Failed to delete connection' }, 500);
        }
    });

export default tenantsRoutes;