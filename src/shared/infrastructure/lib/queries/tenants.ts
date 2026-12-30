import { useQuery, useSuspenseQuery, type UseQueryResult, type QueryClient } from '@tanstack/react-query';
import { getTenant, listTenantConnections, listTenants } from '@/functions/tenants';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: 'active' | 'inactive' | 'suspended' | 'archived' | null;
  createdAt: string | null;
  updatedAt: string | null;
  connections?: TenantConnection[];
}

export interface TenantConnection {
  id: string;
  tenantId: string;
  name: string;
  dbType: 'postgresql' | 'mysql' | 'sqlite' | 'd1';
  connectionString?: string;
  isPrimary: boolean | null;
  status: 'active' | 'inactive' | 'error' | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface TenantsResponse {
  tenants: Tenant[];
}

export interface TenantResponse {
  tenant: Tenant;
}

export interface TenantConnectionsResponse {
  connections: TenantConnection[];
}

// Query keys
export const tenantKeys = {
  all: ['tenants'] as const,
  lists: () => [...tenantKeys.all, 'list'] as const,
  list: () => [...tenantKeys.lists()] as const,
  details: () => [...tenantKeys.all, 'detail'] as const,
  detail: (id: string) => [...tenantKeys.details(), id] as const,
  connections: (id: string) => [...tenantKeys.detail(id), 'connections'] as const,
};

// Fetch tenants
async function fetchTenants(): Promise<TenantsResponse> {
  return listTenants() as Promise<TenantsResponse>;
}

// Fetch tenant by ID
async function fetchTenant(id: string): Promise<TenantResponse> {
  return getTenant({ data: { id } }) as Promise<TenantResponse>;
}

// Fetch tenant connections
async function fetchTenantConnections(id: string): Promise<TenantConnectionsResponse> {
  return listTenantConnections({ data: { id } }) as Promise<TenantConnectionsResponse>;
}

// Hook to get all tenants
export function useTenants(): UseQueryResult<TenantsResponse, Error> {
  return useQuery({
    queryKey: tenantKeys.list(),
    queryFn: fetchTenants,
  });
}

// Hook to get a single tenant
export function useTenant(id: string): UseQueryResult<TenantResponse, Error> {
  return useQuery({
    queryKey: tenantKeys.detail(id),
    queryFn: () => fetchTenant(id),
    enabled: !!id,
  });
}

// Hook to get tenant connections
export function useTenantConnections(
  id: string
): UseQueryResult<TenantConnectionsResponse, Error> {
  return useQuery({
    queryKey: tenantKeys.connections(id),
    queryFn: () => fetchTenantConnections(id),
    enabled: !!id,
  });
}

// Prefetch tenants (for use in loaders)
export async function prefetchTenants(queryClient: QueryClient) {
  return queryClient
    .query({
      queryKey: tenantKeys.list(),
      queryFn: fetchTenants,
    })
    .catch(() => undefined);
}

// Hook to get tenants with suspense (for use after prefetching)
export function useTenantsSuspense() {
  return useSuspenseQuery({
    queryKey: tenantKeys.list(),
    queryFn: fetchTenants,
  });
}

// Prefetch tenant by ID (for use in loaders)
export async function prefetchTenant(queryClient: QueryClient, id: string) {
  return queryClient
    .query({
      queryKey: tenantKeys.detail(id),
      queryFn: () => fetchTenant(id),
    })
    .catch(() => undefined);
}

// Hook to get tenant with suspense (for use after prefetching)
export function useTenantSuspense(id: string) {
  return useSuspenseQuery({
    queryKey: tenantKeys.detail(id),
    queryFn: () => fetchTenant(id),
  });
}

// Prefetch tenant connections (for use in loaders)
export async function prefetchTenantConnections(queryClient: QueryClient, id: string) {
  return queryClient
    .query({
      queryKey: tenantKeys.connections(id),
      queryFn: () => fetchTenantConnections(id),
    })
    .catch(() => undefined);
}

// Hook to get tenant connections with suspense (for use after prefetching)
export function useTenantConnectionsSuspense(id: string) {
  return useSuspenseQuery({
    queryKey: tenantKeys.connections(id),
    queryFn: () => fetchTenantConnections(id),
  });
}

