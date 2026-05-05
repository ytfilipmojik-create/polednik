import { describe, it, expect } from "vitest";
import { encryptToken, decryptToken } from "./aes";

const KEY = "0".repeat(64); // 32 bytes hex

describe("aes-gcm token encryption", () => {
  it("round-trips a token", () => {
    const cipher = encryptToken("my-secret-token", KEY);
    expect(cipher).not.toBe("my-secret-token");
    expect(decryptToken(cipher, KEY)).toBe("my-secret-token");
  });

  it("produces different ciphertext for the same plaintext (random IV)", () => {
    const a = encryptToken("same", KEY);
    const b = encryptToken("same", KEY);
    expect(a).not.toBe(b);
    expect(decryptToken(a, KEY)).toBe("same");
    expect(decryptToken(b, KEY)).toBe("same");
  });

  it("rejects tampered ciphertext", () => {
    const cipher = encryptToken("token", KEY);
    const tampered = cipher.slice(0, -2) + "ff";
    expect(() => decryptToken(tampered, KEY)).toThrow();
  });

  it("throws when key length is wrong", () => {
    expect(() => encryptToken("x", "ab")).toThrow();
  });
});
