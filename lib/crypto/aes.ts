import { randomBytes, createCipheriv, createDecipheriv } from "node:crypto";

const ALG = "aes-256-gcm";
const IV_LEN = 12;

function keyFromHex(hex: string): Buffer {
  if (hex.length !== 64) {
    throw new Error("ENCRYPTION_KEY must be exactly 64 hex chars (32 bytes).");
  }
  return Buffer.from(hex, "hex");
}

export function encryptToken(plaintext: string, keyHex: string): string {
  const key = keyFromHex(keyHex);
  const iv = randomBytes(IV_LEN);
  const cipher = createCipheriv(ALG, key, iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  // formát: iv(12) || tag(16) || ciphertext, hex-encoded
  return Buffer.concat([iv, tag, encrypted]).toString("hex");
}

export function decryptToken(ciphertextHex: string, keyHex: string): string {
  const key = keyFromHex(keyHex);
  const buf = Buffer.from(ciphertextHex, "hex");
  if (buf.length < IV_LEN + 16 + 1) throw new Error("ciphertext too short");
  const iv = buf.subarray(0, IV_LEN);
  const tag = buf.subarray(IV_LEN, IV_LEN + 16);
  const encrypted = buf.subarray(IV_LEN + 16);
  const decipher = createDecipheriv(ALG, key, iv);
  decipher.setAuthTag(tag);
  const plain = Buffer.concat([decipher.update(encrypted), decipher.final()]);
  return plain.toString("utf8");
}
