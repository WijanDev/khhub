export function omitConnectionString<T extends { connectionString?: string }>(
  connection: T,
): Omit<T, 'connectionString'> {
  const { connectionString: _connectionString, ...rest } = connection;
  return rest;
}

export function omitTenantConnectionStrings<
  T extends { connections?: Array<{ connectionString?: string }> | null },
>(tenant: T): T {
  if (!tenant.connections) {
    return tenant;
  }

  return {
    ...tenant,
    connections: tenant.connections.map((connection) => omitConnectionString(connection)),
  };
}
