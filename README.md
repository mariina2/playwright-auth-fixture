# playwright-auth-fixture

Deterministic auth for Playwright suites. Most flaky login failures come from
specs that drive the login form again and again, or from storage state that
changes on every run. This package gives specs two ways to authenticate:

- **Synthetic state** – `buildAuthState()` derives a signed session cookie and
  localStorage entry from its inputs. Same inputs, same output, no network.
  Good for read-only specs and snapshot checks.
- **API login** – set `auth.loginPath` and `auth.password`; the fixture logs in
  once per worker through `APIRequestContext` and reuses the captured
  `storageState`.

## Install

```bash
npm install --save-dev @playwright/test
npm install --save-dev playwright-auth-fixture   # or vendor src/
```

Requires Node 18+ and `@playwright/test` 1.40+.

## Usage

```ts
// playwright.config.ts
export default defineConfig({
  use: { baseURL: process.env.E2E_BASE_URL },
});

// tests/dashboard.spec.ts
import { test, expect } from "playwright-auth-fixture";

test.use({
  auth: {
    loginPath: "/api/login",
    password: process.env.E2E_PASSWORD,
    secret: process.env.E2E_AUTH_SECRET!,
  },
});

test("dashboard lists recent runs", async ({ page, authState }) => {
  await page.context().addCookies(authState.cookies);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Recent runs" })).toBeVisible();
});
```

Environment variables used when `auth` is not overridden:
`E2E_BASE_URL`, `E2E_USERNAME`, `E2E_PASSWORD`, `E2E_AUTH_SECRET`.

## Layout

```
src/storage-state.ts   buildAuthState(), isExpired()
src/fixtures.ts        Playwright test fixture (auth, authState)
src/index.ts           public exports
tests/auth.spec.ts     unit checks for determinism and expiry
```

## Coverage

Target coverage for `src/`: 100% of `storage-state.ts` and the branching in
`authState` (synthetic vs API login). Run `npm test` before opening a PR;
CI blocks on type errors and failing specs.

## Quarantine policy

A spec that fails twice on main without a product change is moved to
`test.fixme` with a linked issue and the failing run URL in the annotation.
Quarantined specs are reviewed every Monday: fix, delete, or keep with a new
owner. Quarantine is never a resting place for auth flakes — those belong in
this fixture.
