import { createHmac } from "node:crypto";

export interface StorageStateCookie {
  name: string;
  value: string;
  domain: string;
  path: string;
  expires: number;
  httpOnly: boolean;
  secure: boolean;
  sameSite: "Strict" | "Lax" | "None";
}

export interface StorageStateOrigin {
  origin: string;
  localStorage: Array<{ name: string; value: string }>;
}

export interface StorageState {
  cookies: StorageStateCookie[];
  origins: StorageStateOrigin[];
}

export interface DeterministicAuthOptions {
  /** Origin of the app under test, e.g. https://staging.example.test */
  baseURL: string;
  /** Shared secret used to sign the synthetic session cookie. */
  secret: string;
  /** User identity encoded into the cookie and localStorage. */
  username: string;
  cookieName?: string;
  /** Fixed epoch seconds so snapshots stay stable across runs. */
  issuedAt?: number;
  ttlSeconds?: number;
}

/**
 * Builds a Playwright-compatible storageState without calling the app.
 * Output depends only on inputs, so the same options always yield the same
 * cookie value and expiry. Useful for read-only specs and snapshot tests.
 */
export function buildAuthState(opts: DeterministicAuthOptions): StorageState {
  const {
    baseURL,
    secret,
    username,
    cookieName = "session",
    issuedAt = 0,
    ttlSeconds = 3600,
  } = opts;
  const url = new URL(baseURL);
  const token = createHmac("sha256", secret)
    .update(`${username}:${issuedAt}`)
    .digest("hex");

  return {
    cookies: [
      {
        name: cookieName,
        value: token,
        domain: url.hostname,
        path: "/",
        expires: issuedAt + ttlSeconds,
        httpOnly: true,
        secure: url.protocol === "https:",
        sameSite: "Lax",
      },
    ],
    origins: [
      {
        origin: url.origin,
        localStorage: [{ name: "auth.user", value: username }],
      },
    ],
  };
}

/** True when the synthetic session cookie is expired at `nowSeconds`. */
export function isExpired(state: StorageState, nowSeconds: number): boolean {
  const session = state.cookies[0];
  return !session || session.expires <= nowSeconds;
}
