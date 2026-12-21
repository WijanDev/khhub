import { env } from 'cloudflare:workers';
import type { Env } from '@/server/env';

export function getWorkerEnv(): Env {
  return env as unknown as Env;
}
