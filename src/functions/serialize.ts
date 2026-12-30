type JsonSafe<T> = T extends Date
  ? string
  : T extends Array<infer U>
    ? Array<JsonSafe<U>>
    : T extends object
      ? { [K in keyof T]: JsonSafe<T[K]> }
      : T;

function toJsonSafeValue(value: unknown): unknown {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map((item) => (item === undefined ? null : toJsonSafeValue(item)));
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(value)) {
      if (nested === undefined || typeof nested === 'function' || typeof nested === 'symbol') {
        continue;
      }
      result[key] = toJsonSafeValue(nested);
    }
    return result;
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    return null;
  }
  return value;
}

export function toJsonSafe<T>(value: T): JsonSafe<T> {
  return toJsonSafeValue(value) as JsonSafe<T>;
}
