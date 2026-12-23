import { createHmac } from "node:crypto";

export interface TotpOptions {
  /** Base32-encoded shared secret (RFC 4648, padding optional). */
  secret: string;
  /** Counter value; defaults to floor(nowSeconds / period). */
  counter?: number;
  periodSeconds?: number;
  digits?: number;
}

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function decodeBase32(input: string): Buffer {
  const clean = input.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  if (!/^[A-Z2-7]+$/.test(clean)) {
    throw new Error(`totp: invalid base32 secret ${JSON.stringify(input)}`);
  }
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const char of clean) {
    value = (value << 5) | BASE32_ALPHABET.indexOf(char);
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

/** RFC 6238 TOTP (HMAC-SHA1) with explicit counter for reproducible tests. */
export function generateTotp(opts: TotpOptions): string {
  const { secret, counter, periodSeconds = 30, digits = 6 } = opts;
  if (!Number.isInteger(digits) || digits < 6 || digits > 8) {
    throw new Error(`totp: digits must be 6-8, got ${digits}`);
  }
  const step = counter ?? Math.floor(Date.now() / 1000 / periodSeconds);
  const message = Buffer.alloc(8);
  message.writeBigUInt64BE(BigInt(step));
  const digest = createHmac("sha1", decodeBase32(secret)).update(message).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    (digest[offset + 1] << 16) |
    (digest[offset + 2] << 8) |
    digest[offset + 3];
  return String(binary % 10 ** digits).padStart(digits, "0");
}
