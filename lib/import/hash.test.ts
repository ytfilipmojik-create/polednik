import { describe, it, expect } from "vitest";
import { sha256Hex } from "./hash";

describe("sha256Hex", () => {
  it("produces deterministic hash for the same buffer", () => {
    const buf = Buffer.from("hello world");
    expect(sha256Hex(buf)).toBe(sha256Hex(buf));
  });

  it("differs for different content", () => {
    expect(sha256Hex(Buffer.from("a"))).not.toBe(sha256Hex(Buffer.from("b")));
  });

  it("returns 64-char hex string", () => {
    expect(sha256Hex(Buffer.from("x"))).toMatch(/^[0-9a-f]{64}$/);
  });
});
