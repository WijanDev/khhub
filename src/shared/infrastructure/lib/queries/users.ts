import { useQuery, useSuspenseQuery, useMutation, type UseQueryResult, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { deleteUser as deleteUserFn, getUser, listUsers, updateUser as updateUserFn } from '@/functions/users';

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | null;
  image: string | null;
  emailVerified: boolean | null;
  banned: boolean | null;
  banReason: string | null;
  banExpires: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UsersResponse {
  users: User[];
}

export interface UserResponse {
  user: User;
}

// Query keys
export const userKeys = {
  all: ['users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  list: () => [...userKeys.lists()] as const,
  details: () => [...userKeys.all, 'detail'] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
};

// Fetch users
async function fetchUsers(): Promise<UsersResponse> {
  return listUsers() as Promise<UsersResponse>;
}

// Fetch user by ID
async function fetchUser(id: string): Promise<UserResponse> {
  return getUser({ data: { id } }) as Promise<UserResponse>;
}

// Hook to get all users
export function useUsers(): UseQueryResult<UsersResponse, Error> {
  return useQuery({
    queryKey: userKeys.list(),
    queryFn: fetchUsers,
  });
}

// Hook to get a single user
export function useUser(id: string): UseQueryResult<UserResponse, Error> {
  return useQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => fetchUser(id),
    enabled: !!id,
  });
}

// Prefetch users (for use in loaders)
export async function prefetchUsers(queryClient: QueryClient) {
  return queryClient
    .query({
      queryKey: userKeys.list(),
      queryFn: fetchUsers,
    })
    .catch(() => undefined);
}

// Hook to get users with suspense (for use after prefetching)
export function useUsersSuspense() {
  return useSuspenseQuery({
    queryKey: userKeys.list(),
    queryFn: fetchUsers,
  });
}

// Prefetch user by ID (for use in loaders)
export async function prefetchUser(queryClient: QueryClient, id: string) {
  return queryClient
    .query({
      queryKey: userKeys.detail(id),
      queryFn: () => fetchUser(id),
    })
    .catch(() => undefined);
}

// Hook to get user with suspense (for use after prefetching)
export function useUserSuspense(id: string) {
  return useSuspenseQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => fetchUser(id),
  });
}

// Delete user function
async function deleteUser(id: string): Promise<{ message: string; user: { id: string; email: string; name: string } }> {
  return deleteUserFn({ data: { id } });
}

// Hook to delete user
export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteUser,
    onSuccess: async () => {
      // Invalidate users list to refresh the data
      await queryClient.invalidateQueries({ queryKey: userKeys.list() });
    },
  });
}

async function updateUser(input: {
  id: string;
  role?: 'user' | 'admin';
  banned?: boolean;
}): Promise<{ message: string; user: User }> {
  return updateUserFn({ data: input }) as Promise<{ message: string; user: User }>;
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateUser,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: userKeys.list() });
    },
  });
}
