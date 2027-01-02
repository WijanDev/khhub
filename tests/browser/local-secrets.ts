export type BrowserSecretFill = {
  authSecret: string;
  email: string;
  password: string;
};

function readVar(contents: string, name: string): string {
  const match = contents.match(new RegExp(`^${name}=(.*)$`, 'm'));
  return match?.[1]?.trim() ?? '';
}

function writeVar(contents: string, name: string, value: string): string {
  if (new RegExp(`^${name}=`, 'm').test(contents)) {
    return contents.replace(new RegExp(`^${name}=.*$`, 'm'), `${name}=${value}`);
  }
  return `${contents.trimEnd()}\n${name}=${value}\n`;
}

function isWeakAuthSecret(secret: string): boolean {
  return !secret || secret.length < 32 || /change-this-in-production/i.test(secret);
}

export function fillMissingBrowserSecrets(contents: string, generated: BrowserSecretFill): string {
  let next = contents;
  if (isWeakAuthSecret(readVar(next, 'AUTH_SECRET'))) {
    next = writeVar(next, 'AUTH_SECRET', generated.authSecret);
  }
  if (!readVar(next, 'BOOTSTRAP_ADMIN_EMAIL')) {
    next = writeVar(next, 'BOOTSTRAP_ADMIN_EMAIL', generated.email);
  }
  if (!readVar(next, 'BOOTSTRAP_ADMIN_PASSWORD')) {
    next = writeVar(next, 'BOOTSTRAP_ADMIN_PASSWORD', generated.password);
  }
  return next;
}
