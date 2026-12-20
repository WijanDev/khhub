import { Hono } from 'hono';
import type { Env, Variables } from '@shared/domain/types';
import { validateJson, validateParam, IdParamSchema, IdTenantParamSchema } from '@shared/infrastructure/http/middleware/validation';
import { AddUserToTenantSchema, UpdateUserRoleSchema } from '@khhub/shared';
import { z } from 'zod';
import { getUseCases } from '@users/application/use-cases/users-use-cases';

// User update schema (specific to this API)
const UpdateUserApiSchema = z.object({
    name: z.string().min(2).max(100).optional(),
    image: z.url().optional(),
    role: z.enum(['user', 'admin']).optional(),
    banned: z.boolean().optional(),
});

const usersRoutes = new Hono<{ Bindings: Env; Variables: Variables }>();

// Chain routes for proper type inference (Hono RPC)
usersRoutes
    // Get all users (cached)
    .get('/', async (c) => {
        try {
            const useCases = getUseCases(c);
            const result = await useCases.getAllUsers.execute();
            return c.json({ users: result });
        } catch (error) {
            console.error('Error fetching users:', error);
            return c.json({ error: 'Failed to fetch users' }, 500);
        }
    })
    // Get user by ID with their tenants (cached)
    .get('/:id', async (c) => {
        const id = c.req.param('id');
        try {
            const useCases = getUseCases(c);
            const result = await useCases.getUserById.execute(id);

            if (!result) {
                return c.json({ error: 'User not found' }, 404);
            }

            return c.json({ user: result });
        } catch (error) {
            console.error('Error fetching user:', error);
            return c.json({ error: 'Failed to fetch user' }, 500);
        }
    })
    // Update user (invalidates cache)
    .put('/:id', validateParam(IdParamSchema), validateJson(UpdateUserApiSchema), async (c) => {
        const { id: userId } = c.req.valid('param');
        try {
            const { name, image, role, banned } = c.req.valid('json');
            const useCases = getUseCases(c);

            const updateData: any = {};
            if (name) updateData.name = name;
            if (image !== undefined) updateData.image = image;
            if (role) updateData.role = role;
            if (banned !== undefined) updateData.banned = banned;

            const user = await useCases.updateUser.execute(userId, updateData);

            if (!user) {
                return c.json({ error: 'User not found' }, 404);
            }

            return c.json({ message: 'User updated', user });
        } catch (error) {
            console.error('Error updating user:', error);
            return c.json({ error: 'Failed to update user' }, 500);
        }
    })
    // Delete user (invalidates cache and sends email)
    .delete('/:id', async (c) => {
        const id = c.req.param('id');
        try {
            const useCases = getUseCases(c);
            const user = await useCases.deleteUser.execute(id);

            if (!user) {
                return c.json({ error: 'User not found' }, 404);
            }

            return c.json({ message: 'User deleted', user });
        } catch (error) {
            console.error('Error deleting user:', error);
            return c.json({ error: 'Failed to delete user' }, 500);
        }
    })
    // === User-Tenant Memberships ===
    // Add user to tenant (invalidates cache)
    .post('/:id/tenants', validateParam(IdParamSchema), validateJson(AddUserToTenantSchema), async (c) => {
        const { id: userId } = c.req.valid('param');
        try {
            const { tenant_id, role } = c.req.valid('json');
            const useCases = getUseCases(c);

            const membership = await useCases.addUserToTenant.execute(userId, tenant_id, role);

            return c.json({ message: 'User added to tenant', membership }, 201);
        } catch (error) {
            console.error('Error adding user to tenant:', error);
            return c.json({ error: 'Failed to add user to tenant' }, 500);
        }
    })
    // Update user role in tenant (invalidates cache)
    .put('/:id/tenants/:tenantId', validateParam(IdTenantParamSchema), validateJson(UpdateUserRoleSchema), async (c) => {
        const { id: userId, tenantId } = c.req.valid('param');
        try {
            const { role } = c.req.valid('json');
            const useCases = getUseCases(c);

            const membership = await useCases.updateUserRole.execute(userId, tenantId, role);

            if (!membership) {
                return c.json({ error: 'Membership not found' }, 404);
            }

            return c.json({ message: 'Role updated', membership });
        } catch (error) {
            console.error('Error updating role:', error);
            return c.json({ error: 'Failed to update role' }, 500);
        }
    })
    // Remove user from tenant (invalidates cache)
    .delete('/:id/tenants/:tenantId', async (c) => {
        const userId = c.req.param('id');
        const tenantId = c.req.param('tenantId');
        try {
            const useCases = getUseCases(c);
            const membership = await useCases.removeUserFromTenant.execute(userId, tenantId);

            if (!membership) {
                return c.json({ error: 'Membership not found' }, 404);
            }

            return c.json({ message: 'User removed from tenant', membership });
        } catch (error) {
            console.error('Error removing user from tenant:', error);
            return c.json({ error: 'Failed to remove user from tenant' }, 500);
        }
    })
    // Purge users cache
    .post('/cache/purge', async (c) => {
        try {
            const useCases = getUseCases(c);
            const deletedCount = await useCases.purgeUsersCache.execute();

            return c.json({
                message: 'Users cache purged successfully',
                deletedCount
            });
        } catch (error) {
            console.error('Error purging users cache:', error);
            return c.json({ error: 'Failed to purge users cache' }, 500);
        }
    });

export default usersRoutes;
