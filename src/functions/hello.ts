import { createServerFn } from '@tanstack/react-start';

export function helloHandler(): { message: string } {
  return { message: 'Hello from KH Hub!' };
}

export const getHello = createServerFn({ method: 'GET' }).handler(() => Promise.resolve(helloHandler()));
