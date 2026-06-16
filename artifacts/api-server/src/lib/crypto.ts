import argon2 from "argon2";
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from "crypto";

const ALGORITHM = "aes-256-gcm";
const KEY_LENGTH = 32;

/**
 * Derives an AES-256 key from the master password using Argon2id.
 * The salt is stored alongside the ciphertext so the key can be re-derived
 * on reveal. The master key is never stored.
 */
export async function deriveKey(masterPassword: string, saltHex: string): Promise<Buffer> {
  const salt = Buffer.from(saltHex, "hex");
  const hash = await argon2.hash(masterPassword, {
    type: argon2.argon2id,
    salt,
    memoryCost: 65536,    // 64 MiB
    timeCost: 3,
    parallelism: 4,
    hashLength: KEY_LENGTH,
    raw: true,
  });
  return Buffer.from(hash);
}

/**
 * Encrypts a plaintext password.
 * Returns { ciphertext (hex), iv (hex), salt (hex) }.
 */
export async function encryptPassword(
  plaintext: string,
  masterPassword: string,
): Promise<{ ciphertext: string; iv: string; salt: string }> {
  const salt = randomBytes(16).toString("hex");
  const iv = randomBytes(12); // 96-bit IV for GCM

  const key = await deriveKey(masterPassword, salt);

  const cipher = createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  // Prepend authTag (16 bytes) to ciphertext
  const ciphertext = Buffer.concat([authTag, encrypted]).toString("hex");

  return { ciphertext, iv: iv.toString("hex"), salt };
}

/**
 * Decrypts a ciphertext using the master password and stored salt/IV.
 */
export async function decryptPassword(
  ciphertextHex: string,
  ivHex: string,
  saltHex: string,
  masterPassword: string,
): Promise<string> {
  const key = await deriveKey(masterPassword, saltHex);
  const iv = Buffer.from(ivHex, "hex");
  const ciphertextWithTag = Buffer.from(ciphertextHex, "hex");

  const authTag = ciphertextWithTag.subarray(0, 16);
  const ciphertext = ciphertextWithTag.subarray(16);

  const decipher = createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString("utf8");
}

/**
 * Verifies the master password by attempting to decrypt a test credential.
 * Returns true if decryption succeeds without throwing.
 */
export async function verifyMasterPassword(
  ciphertextHex: string,
  ivHex: string,
  saltHex: string,
  masterPassword: string,
): Promise<boolean> {
  try {
    await decryptPassword(ciphertextHex, ivHex, saltHex, masterPassword);
    return true;
  } catch {
    return false;
  }
}
