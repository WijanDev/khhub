export function omitConnectionString<T extends object>(
  connection: T,
): Omit<T, 'connectionString'> {
  if (!('connectionString' in connection)) {
    return connection as Omit<T, 'connectionString'>;
  }

  const { connectionString: _connectionString, ...rest } = connection as T & {
    connectionString?: string;
  };
  return rest;
}

export function omitTenantConnectionStrings<
  T extends { connections?: Array<object> | null },
>(tenant: T): T {
  if (!tenant.connections) {
    return tenant;
  }

  return {
    ...tenant,
    connections: tenant.connections.map((connection) => omitConnectionString(connection)),
  };
}
