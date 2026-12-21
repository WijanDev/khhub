type JsonSafe<T> = T extends Date
  ? string
  : T extends Array<infer U>
    ? Array<JsonSafe<U>>
    : T extends object
      ? { [K in keyof T]: JsonSafe<T[K]> }
      : T;

export function toJsonSafe<T>(value: T): JsonSafe<T> {
  return JSON.parse(JSON.stringify(value)) as JsonSafe<T>;
}
