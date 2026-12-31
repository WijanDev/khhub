import { vi } from 'vite-plus/test';

export function createMockKV(options?: { listLimit?: number }): KVNamespace {
  const store = new Map<string, { value: string; expiration?: number }>();
  const defaultListLimit = options?.listLimit ?? 1000;

  return {
    get: vi.fn(async (key: string, type?: 'text' | 'json' | 'arrayBuffer' | 'stream') => {
      const item = store.get(key);
      if (!item) return null;

      if (item.expiration && Date.now() / 1000 > item.expiration) {
        store.delete(key);
        return null;
      }

      if (type === 'json') {
        return JSON.parse(item.value);
      }
      return item.value;
    }),

    put: vi.fn(async (key: string, value: string, options?: { expirationTtl?: number; expiration?: number }) => {
      let expiration: number | undefined;

      if (options?.expiration) {
        expiration = options.expiration;
      } else if (options?.expirationTtl) {
        expiration = Math.floor(Date.now() / 1000) + options.expirationTtl;
      }

      store.set(key, { value, expiration });
    }),

    delete: vi.fn(async (key: string) => {
      store.delete(key);
    }),

    list: vi.fn(async (listOptions?: { prefix?: string; limit?: number; cursor?: string }) => {
      const prefix = listOptions?.prefix || '';
      const matchingKeys = Array.from(store.keys())
        .filter((key) => key.startsWith(prefix))
        .sort();
      const start = listOptions?.cursor ? Number(listOptions.cursor) : 0;
      const limit = listOptions?.limit ?? defaultListLimit;
      const pageKeys = matchingKeys.slice(start, start + limit);
      const nextIndex = start + pageKeys.length;
      const keys = pageKeys.map((name) => ({
        name,
        expiration: store.get(name)?.expiration,
        metadata: {},
      }));

      if (nextIndex >= matchingKeys.length) {
        return {
          keys,
          list_complete: true,
          cacheStatus: null,
        };
      }

      return {
        keys,
        list_complete: false,
        cursor: String(nextIndex),
        cacheStatus: null,
      };
    }),
  } as unknown as KVNamespace;
}

export function createMockD1(): D1Database {
  return {
    prepare: vi.fn(() => ({
      bind: vi.fn().mockReturnThis(),
      first: vi.fn(),
      run: vi.fn(),
      all: vi.fn(),
      raw: vi.fn(),
    })),
    exec: vi.fn(),
    batch: vi.fn(),
  } as unknown as D1Database;
}
