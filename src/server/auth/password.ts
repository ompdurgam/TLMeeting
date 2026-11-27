import "server-only";
import { randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from "node:crypto";

const COST: ScryptOptions = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const derive = (password: string, salt: Buffer) => new Promise<Buffer>((done, fail) => scrypt(password.normalize("NFKC"), salt, 64, COST, (e, key) => (e ? fail(e) : done(key))));

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${(await derive(password, salt)).toString("base64")}`;
}

// Checked when the account does not exist, so both cases take the same time
const NOBODY = `scrypt$${Buffer.alloc(16).toString("base64")}$${Buffer.alloc(64).toString("base64")}`;

export async function verifyPassword(password: string, stored: string | null) {
  const [, salt, hash] = (stored ?? NOBODY).split("$");
  const expected = Buffer.from(hash, "base64");
  const actual = await derive(password, Buffer.from(salt, "base64"));
  return expected.length === actual.length && timingSafeEqual(expected, actual) && stored !== null;
}

/** Readable but strong, for a first sign-in. No look-alike letters. */
export function temporaryPassword() {
  const letters = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  const body = Array.from(randomBytes(14), (b) => letters[b % letters.length]).join("");
  return `${body.slice(0, 5)}-${body.slice(5, 10)}-${body.slice(10)}7`;
}

const COMMON = /^(password|welcome|admin|qwerty|letmein|portal|government|changeme|123456)/i;
/** Why a password is not acceptable, or null. */
export function passwordProblem(password: string, parichay: string): string | null {
  if (password.length < 12) return "Use at least 12 characters.";
  if (password.length > 128) return "Use at most 128 characters.";
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) return "Use letters and at least one number.";
  if (COMMON.test(password) || password.toLowerCase().includes(parichay.split(".")[0].toLowerCase())) return "This password is too easy to guess.";
  return null;
}
