import { beforeAll, describe, expect, it } from "vitest";
import { decrypt, encrypt, maskSecret } from "./crypto";

beforeAll(() => {
  process.env.HAUNT_ENCRYPTION_KEY = "test-key-that-is-at-least-32-characters-long";
});

describe("encrypt / decrypt", () => {
  it("round-trips a secret", () => {
    expect(decrypt(encrypt("sk-test-1234"))).toBe("sk-test-1234");
  });

  it("uses a fresh IV each time", () => {
    expect(encrypt("same")).not.toBe(encrypt("same"));
  });

  it("rejects a tampered payload instead of returning garbage", () => {
    const [v, iv, tag, body] = encrypt("sk-test-1234").split(".");
    const flipped = (body[0] === "A" ? "B" : "A") + body.slice(1);
    expect(() => decrypt([v, iv, tag, flipped].join("."))).toThrow();
  });

  it("rejects payloads in an unknown format", () => {
    expect(() => decrypt("plain-text")).toThrow("Unrecognised encrypted payload");
  });
});

describe("maskSecret", () => {
  it("shows only the last four characters", () => {
    expect(maskSecret("sk-abcdefwxyz")).toBe("••••wxyz");
    expect(maskSecret(undefined)).toBeNull();
  });
});
