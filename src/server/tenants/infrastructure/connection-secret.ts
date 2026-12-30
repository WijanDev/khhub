import { requireStrongAuthSecret } from '../../auth/auth-secret';

const ENCRYPTED_PREFIX = 'enc:v1:';
const IV_BYTES = 12;

function requireAuthSecret(secret: string | undefined): string {
  try {
    return requireStrongAuthSecret(secret);
  } catch (error) {
    if (!secret) {
      throw new Error('AUTH_SECRET is required to protect connection strings');
    }
    throw error;
  }
}

async function importAesKey(secret: string): Promise<CryptoKey> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
  return crypto.subtle.importKey('raw', digest, 'AES-GCM', false, ['encrypt', 'decrypt']);
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCodePoint(byte);
  }
  return btoa(binary);
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.codePointAt(index) ?? 0;
  }
  return bytes;
}

export function isEncryptedConnectionString(value: string): boolean {
  return value.startsWith(ENCRYPTED_PREFIX);
}

export async function encryptConnectionString(
  plaintext: string,
  secret: string | undefined,
): Promise<string> {
  const key = await importAesKey(requireAuthSecret(secret));
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plaintext),
  );
  const packed = new Uint8Array(iv.length + cipher.byteLength);
  packed.set(iv, 0);
  packed.set(new Uint8Array(cipher), iv.length);
  return `${ENCRYPTED_PREFIX}${bytesToBase64(packed)}`;
}

export async function decryptConnectionString(
  stored: string,
  secret: string | undefined,
): Promise<string> {
  if (!isEncryptedConnectionString(stored)) {
    return stored;
  }

  const key = await importAesKey(requireAuthSecret(secret));
  const packed = base64ToBytes(stored.slice(ENCRYPTED_PREFIX.length));
  const iv = packed.slice(0, IV_BYTES);
  const cipher = packed.slice(IV_BYTES);
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
  return new TextDecoder().decode(plain);
}
