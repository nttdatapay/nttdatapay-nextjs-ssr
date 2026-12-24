import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH = 32;
const IV_LENGTH = 12;
const TAG_LENGTH = 16;

function decodeKey(base64Key) {
  const key = Buffer.from(base64Key, "base64");
  if (key.length !== KEY_LENGTH) {
    throw new Error(`Invalid key length: expected ${KEY_LENGTH} bytes, got ${key.length} bytes`);
  }
  return key;
}

/** Encrypts text with a base64 256-bit key; returns base64 of IV || ciphertext || tag. */
export function encrypt(plainText, base64Key) {
  if (!plainText || !base64Key) {
    throw new Error("String to encrypt and Key is required.");
  }
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, decodeKey(base64Key), iv);
  const cipherText = Buffer.concat([cipher.update(plainText, "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipherText, cipher.getAuthTag()]).toString("base64");
}

/** Decrypts base64 of IV || ciphertext || tag, throwing if it was altered. */
export function decrypt(encData, base64Key) {
  if (!encData || !base64Key) {
    throw new Error("Encrypted String to decrypt and Key is required.");
  }
  const key = decodeKey(base64Key);
  // Form decoding turns "+" into a space.
  const raw = Buffer.from(encData.trim().replaceAll(" ", "+"), "base64");
  if (raw.length <= IV_LENGTH + TAG_LENGTH) {
    throw new Error("Invalid encrypted data length");
  }
  const decipher = createDecipheriv(ALGORITHM, key, raw.subarray(0, IV_LENGTH), { authTagLength: TAG_LENGTH });
  decipher.setAuthTag(raw.subarray(-TAG_LENGTH));
  const cipherText = raw.subarray(IV_LENGTH, -TAG_LENGTH);
  return Buffer.concat([decipher.update(cipherText), decipher.final()]).toString("utf8");
}
