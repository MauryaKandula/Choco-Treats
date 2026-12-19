// Runtime-agnostic cryptographic utilities using Web Standard SubtleCrypto
// Works identically in Node.js 22+ (Express preview / Vitest) and Cloudflare Workers / Pages Functions.

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const PBKDF2_ITERATIONS = 100_000; // Cloudflare Workers maximum supported PBKDF2 iteration count

function getCrypto(): Crypto {
  if (typeof globalThis.crypto === 'undefined' || !globalThis.crypto.subtle) {
    throw new Error('Web Crypto API is unavailable in this runtime.');
  }
  return globalThis.crypto;
}

export function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

export function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim().toLowerCase();
  if (clean.length % 2 !== 0 || !/^[0-9a-f]*$/.test(clean)) {
    return new Uint8Array(0);
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function randomBytes(length: number): Uint8Array {
  const bytes = new Uint8Array(length);
  getCrypto().getRandomValues(bytes);
  return bytes;
}

export function randomHex(byteLength = 16): string {
  return bytesToHex(randomBytes(byteLength));
}

export function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const bufA = enc.encode(a);
  const bufB = enc.encode(b);
  if (bufA.length !== bufB.length) {
    // Still run constant-time loop on self to avoid short-circuit timing leakage
    let diff = bufA.length ^ bufB.length;
    for (let i = 0; i < bufA.length; i++) {
      diff |= bufA[i] ^ bufA[i];
    }
    return diff === 0 && false;
  }
  let diff = 0;
  for (let i = 0; i < bufA.length; i++) {
    diff |= bufA[i] ^ bufB[i];
  }
  return diff === 0;
}

export async function sha256Hex(input: string): Promise<string> {
  const enc = new TextEncoder();
  const digest = await getCrypto().subtle.digest('SHA-256', enc.encode(input));
  return bytesToHex(new Uint8Array(digest));
}

export async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await getCrypto().subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await getCrypto().subtle.sign('HMAC', key, enc.encode(payload));
  return bytesToHex(new Uint8Array(sig));
}

export async function verifyHmacSha256(
  secret: string,
  payload: string,
  providedHex: string
): Promise<boolean> {
  if (!secret || !providedHex) return false;
  const expected = await hmacSha256Hex(secret, payload);
  return timingSafeEqualStr(expected.toLowerCase(), providedHex.trim().toLowerCase());
}

// PBKDF2-SHA256 Password Hashing: format "pbkdf2_sha256$<iterations>$<saltHex>$<hashHex>"
export async function hashPassword(password: string, customSaltHex?: string): Promise<string> {
  const saltHex = customSaltHex || randomHex(16);
  const saltBytes = hexToBytes(saltHex);
  const enc = new TextEncoder();
  const keyMaterial = await getCrypto().subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await getCrypto().subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: PBKDF2_ITERATIONS,
    },
    keyMaterial,
    256
  );
  return `pbkdf2_sha256$${PBKDF2_ITERATIONS}$${saltHex}$${bytesToHex(new Uint8Array(derived))}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2_sha256') return false;
  const iterations = Number(parts[1]);
  const saltHex = parts[2];
  const expectedHex = parts[3];
  if (!Number.isFinite(iterations) || iterations < 10_000 || !saltHex || !expectedHex) return false;

  const saltBytes = hexToBytes(saltHex);
  const enc = new TextEncoder();
  const keyMaterial = await getCrypto().subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await getCrypto().subtle.deriveBits(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations,
    },
    keyMaterial,
    256
  );
  return timingSafeEqualStr(bytesToHex(new Uint8Array(derived)), expectedHex);
}

// Base32 encode/decode for RFC 6238 TOTP secrets
export function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let output = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

export function base32Decode(input: string): Uint8Array {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20)); // 160-bit secret per RFC 4226/6238
}

export function buildOtpAuthUri(params: {
  issuer?: string;
  accountEmail: string;
  secret: string;
}): string {
  const issuer = params.issuer || 'Choco by Ammu';
  const label = encodeURIComponent(`${issuer}:${params.accountEmail}`);
  const encIssuer = encodeURIComponent(issuer);
  return `otpauth://totp/${label}?secret=${params.secret}&issuer=${encIssuer}&algorithm=SHA1&digits=6&period=30`;
}

export async function generateTotpCode(
  secretBase32: string,
  timestampMs = Date.now(),
  stepSeconds = 30
): Promise<string> {
  const keyBytes = base32Decode(secretBase32);
  const counter = Math.floor(timestampMs / 1000 / stepSeconds);
  const counterBuf = new ArrayBuffer(8);
  const view = new DataView(counterBuf);
  view.setUint32(0, Math.floor(counter / 0x100000000), false);
  view.setUint32(4, counter >>> 0, false);

  const key = await getCrypto().subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await getCrypto().subtle.sign('HMAC', key, counterBuf));
  const offset = sig[sig.length - 1] & 0x0f;
  const binary =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

export async function verifyTotpCode(
  secretBase32: string,
  code: string,
  timestampMs = Date.now(),
  windowSteps = 1
): Promise<boolean> {
  const cleanCode = code.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanCode)) return false;
  for (let delta = -windowSteps; delta <= windowSteps; delta++) {
    const candidate = await generateTotpCode(secretBase32, timestampMs + delta * 30_000);
    if (timingSafeEqualStr(candidate, cleanCode)) {
      return true;
    }
  }
  return false;
}

export function generateRecoveryCodes(count = 8): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const raw = randomHex(5).toUpperCase(); // 10 hex chars -> XXXXX-XXXXX
    codes.push(`${raw.slice(0, 5)}-${raw.slice(5, 10)}`);
  }
  return codes;
}

export async function hashRecoveryCode(code: string): Promise<string> {
  return sha256Hex(`cba-recovery:${code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')}`);
}

export function generateOrderReference(): string {
  const d = new Date();
  const ymd = `${d.getUTCFullYear().toString().slice(-2)}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const entropy = randomHex(3).toUpperCase(); // 6 random hex chars (16.7M combinations/day)
  return `CBA-${ymd}-${entropy}`;
}

export function generateTrackingToken(): string {
  return randomHex(16);
}
