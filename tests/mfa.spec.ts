import { decodeBase32, generateTotp } from "../src/mfa/totp";
import { test, expect } from "../src/fixtures";

// RFC 6238 appendix B test vector, SHA-1, secret "12345678901234567890".
const rfcSecret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

test("generateTotp matches RFC 6238 test vectors", () => {
  expect(generateTotp({ secret: rfcSecret, counter: Math.floor(59 / 30), digits: 8 }))
    .toBe("94287082");
  expect(generateTotp({ secret: rfcSecret, counter: Math.floor(1111111109 / 30), digits: 8 }))
    .toBe("07081804");
});

test("generateTotp is stable for a fixed counter", () => {
  const code = generateTotp({ secret: "JBSWY3DPEHPK3PXP", counter: 42 });
  expect(code).toMatch(/^\d{6}$/);
  expect(generateTotp({ secret: "JBSWY3DPEHPK3PXP", counter: 42 })).toBe(code);
});

test("decodeBase32 rejects non-base32 input", () => {
  expect(decodeBase32("JBSWY3DPEHPK3PXP").length).toBe(10);
  expect(() => decodeBase32("not base32!")).toThrow(/invalid base32/);
});
