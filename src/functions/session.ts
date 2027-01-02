import { createServerFn } from '@tanstack/react-start';
import { getRequest, getRequestHeaders } from '@tanstack/react-start/server';
import { readStartSession } from './session.server';
import { getWorkerEnv } from './worker-env';

export const getSessionFn = createServerFn({ method: 'GET' }).handler(async () => {
  const request = getRequest();
  return readStartSession(getWorkerEnv(), request, getRequestHeaders());
});
