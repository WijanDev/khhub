import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { publisherMiddleware } from './middleware';
import { getWorkerEnv } from './worker-env';
import {
  createPublisherHandler,
  linkPublisherLoginHandler,
  listPublisherLoginsHandler,
  listPublishersHandler,
  markPublisherInactiveHandler,
  unlinkPublisherLoginHandler,
  updatePublisherHandler,
} from './publishers.server';

const OptionalTenantSchema = z.object({
  tenantId: z.string().min(1).optional(),
});

const CreatePublisherSchema = OptionalTenantSchema.extend({
  displayName: z.string(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const UpdatePublisherSchema = OptionalTenantSchema.extend({
  id: z.string().min(1),
  displayName: z.string().optional(),
  email: z.string().optional().nullable(),
  phone: z.string().optional().nullable(),
  notes: z.string().optional().nullable(),
});

const PublisherIdSchema = OptionalTenantSchema.extend({
  id: z.string().min(1),
});

const LinkPublisherSchema = OptionalTenantSchema.extend({
  publisherId: z.string().min(1),
  userId: z.string().min(1),
});

const UnlinkPublisherSchema = OptionalTenantSchema.extend({
  publisherId: z.string().min(1),
});

export const listPublishersFn = createServerFn({ method: 'GET' })
  .middleware([publisherMiddleware])
  .validator(OptionalTenantSchema)
  .handler(async ({ data, context }) => listPublishersHandler(getWorkerEnv(), context.actor, data));

export const createPublisherFn = createServerFn({ method: 'POST' })
  .middleware([publisherMiddleware])
  .validator(CreatePublisherSchema)
  .handler(async ({ data, context }) => createPublisherHandler(getWorkerEnv(), context.actor, data));

export const updatePublisherFn = createServerFn({ method: 'POST' })
  .middleware([publisherMiddleware])
  .validator(UpdatePublisherSchema)
  .handler(async ({ data, context }) => updatePublisherHandler(getWorkerEnv(), context.actor, data));

export const markPublisherInactiveFn = createServerFn({ method: 'POST' })
  .middleware([publisherMiddleware])
  .validator(PublisherIdSchema)
  .handler(async ({ data, context }) =>
    markPublisherInactiveHandler(getWorkerEnv(), context.actor, data),
  );

export const linkPublisherLoginFn = createServerFn({ method: 'POST' })
  .middleware([publisherMiddleware])
  .validator(LinkPublisherSchema)
  .handler(async ({ data, context }) =>
    linkPublisherLoginHandler(getWorkerEnv(), context.actor, data),
  );

export const unlinkPublisherLoginFn = createServerFn({ method: 'POST' })
  .middleware([publisherMiddleware])
  .validator(UnlinkPublisherSchema)
  .handler(async ({ data, context }) =>
    unlinkPublisherLoginHandler(getWorkerEnv(), context.actor, data),
  );

export const listPublisherLoginsFn = createServerFn({ method: 'GET' })
  .middleware([publisherMiddleware])
  .validator(OptionalTenantSchema)
  .handler(async ({ data, context }) =>
    listPublisherLoginsHandler(getWorkerEnv(), context.actor, data),
  );
