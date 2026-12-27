import { afterEach } from 'vite-plus/test';

afterEach(async () => {
  if (typeof document === 'undefined') {
    return;
  }

  const { cleanup } = await import('@testing-library/react');
  cleanup();
});
