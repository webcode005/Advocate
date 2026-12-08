import { ClientIntakeFormInput } from '../types/legal';

const RATE_LIMIT_KEY = 'shv_chamber_rate_limit_v1';
const MAX_SUBMISSIONS_WINDOW = 5;
const WINDOW_MS = 10 * 60 * 1000; // 10 minutes

export const FIELD_LIMITS = {
  fullName: 100,
  email: 120,
  phone: 24,
  opposingParty: 140,
  caseNumber: 80,
  summaryMin: 30,
  summaryMax: 2500,
  notesMax: 600,
} as const;

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const PHONE_REGEX = /^\+?[0-9\s\-()]{10,20}$/;

/**
 * Strips HTML tags, angle brackets, javascript: URIs, and unsafe control chars.
 */
export function sanitizeText(value: string, maxLength = 500): string {
  const cleaned = value
    .replace(/<[^>]*>?/gm, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+\s*=/gi, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();
  return cleaned.slice(0, maxLength);
}

export function sanitizeEmail(value: string): string {
  return sanitizeText(value, FIELD_LIMITS.email).toLowerCase();
}

export function sanitizePhone(value: string): string {
  return value.replace(/[^0-9+\-\s()]/g, '').trim().slice(0, FIELD_LIMITS.phone);
}

export interface IntakeValidationErrors {
  fullName?: string;
  email?: string;
  phone?: string;
  opposingParty?: string;
  jurisdiction?: string;
  summary?: string;
  consentAccepted?: string;
  general?: string;
}

export function validateIntakeForm(input: ClientIntakeFormInput): IntakeValidationErrors {
  const errors: IntakeValidationErrors = {};

  if (input.honeypot.trim().length > 0) {
    errors.general = 'Automated submission detected and blocked.';
    return errors;
  }

  const name = sanitizeText(input.fullName, FIELD_LIMITS.fullName);
  if (name.length < 2) {
    errors.fullName = 'Enter your full legal name (at least 2 characters).';
  }

  const email = sanitizeEmail(input.email);
  if (!EMAIL_REGEX.test(email)) {
    errors.email = 'Enter a valid email address for confidential correspondence.';
  }

  const phone = sanitizePhone(input.phone);
  const digitsOnly = phone.replace(/\D/g, '');
  if (!PHONE_REGEX.test(phone) || digitsOnly.length < 10 || digitsOnly.length > 15) {
    errors.phone = 'Enter a valid 10-digit mobile number (with optional +91 country code).';
  }

  if (!input.jurisdiction || input.jurisdiction.trim().length < 2) {
    errors.jurisdiction = 'Select the relevant court or jurisdiction.';
  }

  const opposing = sanitizeText(input.opposingParty, FIELD_LIMITS.opposingParty);
  if (opposing.length < 2) {
    errors.opposingParty =
      'Provide the opposing party name (or enter "Not Applicable / Advisory") for conflict screening.';
  }

  const summary = sanitizeText(input.summary, FIELD_LIMITS.summaryMax);
  if (summary.length < FIELD_LIMITS.summaryMin) {
    errors.summary = `Please provide at least ${FIELD_LIMITS.summaryMin} characters describing the legal matter.`;
  }

  if (!input.consentAccepted) {
    errors.consentAccepted =
      'You must acknowledge the Bar Council informational notice and conflict-check disclaimer.';
  }

  return errors;
}

export function validateBookingContact(name: string, email: string, phone: string): {
  name?: string;
  email?: string;
  phone?: string;
} {
  const errors: { name?: string; email?: string; phone?: string } = {};
  if (sanitizeText(name, FIELD_LIMITS.fullName).length < 2) {
    errors.name = 'Enter your full name.';
  }
  if (!EMAIL_REGEX.test(sanitizeEmail(email))) {
    errors.email = 'Enter a valid email address.';
  }
  const digits = sanitizePhone(phone).replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    errors.phone = 'Enter a valid 10-digit mobile number.';
  }
  return errors;
}

/**
 * Generates a cryptographically strong submission nonce (CSRF / replay guard).
 */
export function generateSubmissionNonce(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateReferenceCode(prefix: 'SHV' | 'APT'): string {
  const year = new Date().getFullYear();
  const bytes = new Uint8Array(3);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    bytes[0] = Math.floor(Math.random() * 256);
    bytes[1] = Math.floor(Math.random() * 256);
    bytes[2] = Math.floor(Math.random() * 256);
  }
  const num = ((bytes[0] << 16) | (bytes[1] << 8) | bytes[2]) % 900000 + 100000;
  return `${prefix}-${year}-${num}`;
}

/**
 * Computes SHA-256 hex digest using SubtleCrypto.
 */
export async function sha256Hex(data: string | ArrayBuffer): Promise<string> {
  const buffer = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback hash only if SubtleCrypto is unavailable in non-HTTPS test env
  const bytes = new Uint8Array(buffer instanceof ArrayBuffer ? buffer : buffer.buffer);
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < bytes.length; i++) {
    h1 = Math.imul(h1 ^ bytes[i], 2654435761);
    h2 = Math.imul(h2 ^ bytes[i], 1597334677);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`.repeat(4);
}

/**
 * Sliding-window client-side rate limiter to deter automated intake spam.
 */
export function checkAndRecordRateLimit(): { allowed: boolean; retryAfterSec: number } {
  try {
    const now = Date.now();
    const raw = localStorage.getItem(RATE_LIMIT_KEY);
    const timestamps: number[] = raw ? JSON.parse(raw) : [];
    const recent = timestamps.filter((t) => now - t < WINDOW_MS);
    if (recent.length >= MAX_SUBMISSIONS_WINDOW) {
      const oldest = Math.min(...recent);
      const retryAfterSec = Math.max(1, Math.ceil((WINDOW_MS - (now - oldest)) / 1000));
      return { allowed: false, retryAfterSec };
    }
    recent.push(now);
    localStorage.setItem(RATE_LIMIT_KEY, JSON.stringify(recent));
    return { allowed: true, retryAfterSec: 0 };
  } catch {
    return { allowed: true, retryAfterSec: 0 };
  }
}

/**
 * Web Crypto AES-256-GCM encryption at rest for local browser chamber vault.
 */
const VAULT_KEY_STORAGE = 'shv_vault_jwk_v1';

async function getOrCreateVaultKey(): Promise<CryptoKey | null> {
  if (typeof crypto === 'undefined' || !crypto.subtle) {
    return null;
  }
  try {
    const existing = localStorage.getItem(VAULT_KEY_STORAGE);
    if (existing) {
      const jwk = JSON.parse(existing) as JsonWebKey;
      return await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );
    }
    const key = await crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );
    const exported = await crypto.subtle.exportKey('jwk', key);
    localStorage.setItem(VAULT_KEY_STORAGE, JSON.stringify(exported));
    return key;
  } catch {
    return null;
  }
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function encryptVaultData(payload: unknown): Promise<string> {
  const plaintext = JSON.stringify(payload);
  const key = await getOrCreateVaultKey();
  if (!key) {
    return JSON.stringify({ alg: 'PLAIN_FALLBACK', data: plaintext });
  }
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );
  return JSON.stringify({
    alg: 'AES-256-GCM',
    iv: bytesToBase64(iv),
    ct: bytesToBase64(new Uint8Array(cipherBuffer)),
  });
}

export async function decryptVaultData<T>(stored: string, fallback: T): Promise<T> {
  try {
    const envelope = JSON.parse(stored) as {
      alg?: string;
      iv?: string;
      ct?: string;
      data?: string;
    };
    if (envelope.alg === 'PLAIN_FALLBACK' && envelope.data) {
      return JSON.parse(envelope.data) as T;
    }
    if (envelope.alg === 'AES-256-GCM' && envelope.iv && envelope.ct) {
      const key = await getOrCreateVaultKey();
      if (!key) return fallback;
      const iv = base64ToBytes(envelope.iv);
      const ct = base64ToBytes(envelope.ct);
      const plainBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv },
        key,
        ct
      );
      const decoded = new TextDecoder().decode(plainBuffer);
      return JSON.parse(decoded) as T;
    }
    return fallback;
  } catch {
    return fallback;
  }
}
