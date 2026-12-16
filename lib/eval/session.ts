/** Evaluation sign-in: server-side passphrase check and a signed, short-lived session cookie. */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const EVAL_COOKIE = "fc_eval";
export const SESSION_SECONDS = 2 * 60 * 60;

const digest = (s: string) => createHash("sha256").update(s).digest();

/** Constant-time comparison; an empty configured token never matches. */
export function passphraseMatches(given: string, expected: string): boolean {
  if (!expected || expected.length < 24) return false;
  return timingSafeEqual(digest(given), digest(expected));
}

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("base64url");

export function createSessionValue(nowMs: number, secret: string): string {
  const exp = String(Math.floor(nowMs / 1000) + SESSION_SECONDS);
  return `${exp}.${sign(exp, secret)}`;
}

export function verifySessionValue(value: string | undefined, nowMs: number, secret: string): boolean {
  if (!value || !secret || secret.length < 24) return false;
  const [exp, sig] = value.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp)) return false;
  if (Number(exp) * 1000 < nowMs) return false;
  const expected = sign(exp, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function readCookie(header: string | null, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return v.join("=");
  }
  return undefined;
}
