import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const ENVELOPE_PREFIX = 'enc:v1:';
const KEY_BYTES = 32;
const IV_BYTES = 12;
const AUTH_TAG_BYTES = 16;

export interface SensitivePiiData {
  legalName?: string;
  dob?: string;
  residentialAddress?: string;
  annualIncome?: string;
}

function createCryptoConfigError(message: string): Error & { statusCode: number } {
  const err = new Error(message) as Error & { statusCode: number };
  err.statusCode = 503;
  return err;
}

/**
 * Validates and decodes a 32-byte (256-bit) encryption key from process.env.PII_ENCRYPTION_KEY
 * (or an explicit programmatic override in tests).
 *
 * Accepted exact 32-byte encodings:
 *  - 64-character hex string (e.g., `openssl rand -hex 32`)
 *  - 44-character base64 / 43-character base64url string decoding to 32 bytes (e.g., `openssl rand -base64 32`)
 *
 * Fails closed whenever the key is missing or does not decode to exactly 32 bytes.
 * Never falls back to hardcoded defaults or other service credentials, and never logs the key.
 */
export function resolvePiiEncryptionKey(overrideSecret?: string): Buffer {
  const raw = overrideSecret !== undefined ? overrideSecret : process.env.PII_ENCRYPTION_KEY;
  const trimmed = typeof raw === 'string' ? raw.trim() : '';

  if (!trimmed) {
    throw createCryptoConfigError(
      'Server PII encryption key is missing. Configure a 32-byte key in process.env.PII_ENCRYPTION_KEY.'
    );
  }

  let keyBuffer: Buffer | null = null;

  if (/^[0-9a-fA-F]{64}$/.test(trimmed)) {
    keyBuffer = Buffer.from(trimmed, 'hex');
  } else if (/^(?:[A-Za-z0-9+/]{43}=|[A-Za-z0-9_-]{43}=?)$/.test(trimmed)) {
    const normalized = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.length === 43 ? `${normalized}=` : normalized;
    const decoded = Buffer.from(padded, 'base64');
    if (decoded.length === KEY_BYTES && decoded.toString('base64') === padded) {
      keyBuffer = decoded;
    }
  }

  if (!keyBuffer || keyBuffer.length !== KEY_BYTES) {
    throw createCryptoConfigError(
      `Invalid PII_ENCRYPTION_KEY: key must decode to exactly ${KEY_BYTES} bytes (64-char hex or 44-char base64).`
    );
  }

  return keyBuffer;
}

export function isPiiEncryptionConfigured(overrideSecret?: string): boolean {
  try {
    resolvePiiEncryptionKey(overrideSecret);
    return true;
  } catch {
    return false;
  }
}

export function assertPiiEncryptionConfigured(overrideSecret?: string): void {
  resolvePiiEncryptionKey(overrideSecret);
}

export function encryptStringValue(plaintext: string, overrideSecret?: string): string {
  const key = resolvePiiEncryptionKey(overrideSecret);
  const clean = plaintext ?? '';
  if (!clean) return '';

  const iv = crypto.randomBytes(IV_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_BYTES });
  const encrypted = Buffer.concat([cipher.update(clean, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return `${ENVELOPE_PREFIX}${iv.toString('base64')}:${authTag.toString('base64')}:${encrypted.toString('base64')}`;
}

export function decryptStringValue(payload: string, overrideSecret?: string): string {
  if (!payload || typeof payload !== 'string') {
    throw new Error('Encrypted PII payload is missing.');
  }
  if (!payload.startsWith(ENVELOPE_PREFIX)) {
    throw new Error('Refusing unencrypted or unrecognized PII payload format.');
  }

  const key = resolvePiiEncryptionKey(overrideSecret);
  const rest = payload.slice(ENVELOPE_PREFIX.length);
  const parts = rest.split(':');
  if (parts.length !== 3) {
    throw new Error('Malformed encrypted PII envelope.');
  }

  const [ivB64, tagB64, dataB64] = parts;
  const iv = Buffer.from(ivB64, 'base64');
  const authTag = Buffer.from(tagB64, 'base64');
  const ciphertext = Buffer.from(dataB64, 'base64');

  if (iv.length !== IV_BYTES || authTag.length !== AUTH_TAG_BYTES || ciphertext.length === 0) {
    throw new Error('Invalid AES-256-GCM envelope parameters.');
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_BYTES });
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
  return decrypted.toString('utf8');
}

export function encryptSensitivePii(data: SensitivePiiData, overrideSecret?: string): Record<string, string> {
  // Always validate 32-byte key upfront and fail closed before returning or storing anything
  resolvePiiEncryptionKey(overrideSecret);

  const out: Record<string, string> = {};
  if (data.legalName) out.legalNameEnc = encryptStringValue(data.legalName, overrideSecret);
  if (data.dob) out.dobEnc = encryptStringValue(data.dob, overrideSecret);
  if (data.residentialAddress) {
    out.residentialAddressEnc = encryptStringValue(data.residentialAddress, overrideSecret);
  }
  if (data.annualIncome) out.annualIncomeEnc = encryptStringValue(data.annualIncome, overrideSecret);
  return out;
}

export function decryptSensitivePii(
  docData: Record<string, any> | undefined,
  overrideSecret?: string
): SensitivePiiData {
  if (!docData) return {};

  const hasEncryptedFields =
    Boolean(docData.legalNameEnc) ||
    Boolean(docData.dobEnc) ||
    Boolean(docData.residentialAddressEnc) ||
    Boolean(docData.annualIncomeEnc);

  if (!hasEncryptedFields) {
    return {};
  }

  // Fail closed if the encryption key is missing or invalid
  resolvePiiEncryptionKey(overrideSecret);

  const result: SensitivePiiData = {};
  if (typeof docData.legalNameEnc === 'string' && docData.legalNameEnc) {
    result.legalName = decryptStringValue(docData.legalNameEnc, overrideSecret);
  }
  if (typeof docData.dobEnc === 'string' && docData.dobEnc) {
    result.dob = decryptStringValue(docData.dobEnc, overrideSecret);
  }
  if (typeof docData.residentialAddressEnc === 'string' && docData.residentialAddressEnc) {
    result.residentialAddress = decryptStringValue(docData.residentialAddressEnc, overrideSecret);
  }
  if (typeof docData.annualIncomeEnc === 'string' && docData.annualIncomeEnc) {
    result.annualIncome = decryptStringValue(docData.annualIncomeEnc, overrideSecret);
  }

  return result;
}
