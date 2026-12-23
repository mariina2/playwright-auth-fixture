import { buildAuthState, isExpired } from "../src/storage-state";
import { test, expect } from "../src/fixtures";

const options = {
  baseURL: "https://staging.example.test",
  secret: "test-secret",
  username: "rina",
  issuedAt: 1_700_000_000,
  ttlSeconds: 600,
};

test("buildAuthState is deterministic for identical options", () => {
  const first = buildAuthState(options);
  const second = buildAuthState(options);
  expect(first).toEqual(second);
  expect(first.cookies[0].expires).toBe(1_700_000_600);
  expect(first.cookies[0].domain).toBe("staging.example.test");
  expect(first.cookies[0].secure).toBe(true);
});

test("buildAuthState separates users and flags expiry", () => {
  const rina = buildAuthState(options);
  const omar = buildAuthState({ ...options, username: "omar" });

  expect(rina.cookies[0].value).not.toBe(omar.cookies[0].value);
  expect(isExpired(rina, 1_700_000_599)).toBe(false);
  expect(isExpired(rina, 1_700_000_600)).toBe(true);
});
