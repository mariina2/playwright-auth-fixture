import { test as base, expect, type APIRequestContext } from "@playwright/test";
import {
  buildAuthState,
  type DeterministicAuthOptions,
  type StorageState,
} from "./storage-state";

export interface AuthOptions extends Partial<DeterministicAuthOptions> {
  /**
   * Optional login endpoint (relative to baseURL). When set, the fixture
   * performs one real API login per worker through APIRequestContext and
   * captures the resulting storageState.
   */
  loginPath?: string;
  /** Password for the API login, usually from E2E_PASSWORD. */
  password?: string;
}

export interface AuthFixtures {
  auth: AuthOptions;
  authState: StorageState;
}

async function loginViaApi(
  request: APIRequestContext,
  baseURL: string,
  loginPath: string,
  username: string,
  password: string,
): Promise<StorageState> {
  const response = await request.post(new URL(loginPath, baseURL).toString(), {
    data: { username, password },
  });
  if (!response.ok()) {
    throw new Error(
      `auth fixture: POST ${loginPath} failed with ${response.status()} for ${username}`,
    );
  }
  return (await request.storageState()) as StorageState;
}

export const test = base.extend<AuthFixtures>({
  auth: [
    {
      secret: process.env.E2E_AUTH_SECRET ?? "local-e2e-secret",
      username: process.env.E2E_USERNAME ?? "e2e-user",
      password: process.env.E2E_PASSWORD,
    },
    { option: true },
  ],

  authState: async ({ auth, baseURL, request }, use) => {
    const resolvedBaseURL = auth.baseURL ?? baseURL ?? process.env.E2E_BASE_URL;
    if (!resolvedBaseURL) {
      throw new Error(
        "auth fixture needs a baseURL: set Playwright `use.baseURL` or E2E_BASE_URL",
      );
    }

    const state = auth.loginPath && auth.password
      ? await loginViaApi(
          request,
          resolvedBaseURL,
          auth.loginPath,
          auth.username ?? "e2e-user",
          auth.password,
        )
      : buildAuthState({
          ...auth,
          baseURL: resolvedBaseURL,
          secret: auth.secret ?? "local-e2e-secret",
          username: auth.username ?? "e2e-user",
        });

    await use(state);
  },
});

export { expect };
