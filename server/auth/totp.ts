/** TOTP (RFC 6238: SHA-1, 6 digits, 30 s) for mandatory staff 2FA (PRD ADM-12). */
import { Secret, TOTP } from "otpauth";

const PERIOD = 30;

export function newTotpSecret(): string {
  return new Secret({ size: 20 }).base32;
}

export function totpUri(secretBase32: string, account: string, issuer: string): string {
  return new TOTP({ issuer, label: account, algorithm: "SHA1", digits: 6, period: PERIOD, secret: Secret.fromBase32(secretBase32) }).toString();
}

/**
 * Checks a code (±1 step for clock drift) and returns its time step, or null. A step at or
 * before `lastStep` is refused, so an observed code can't be used twice.
 */
export function checkTotp(secretBase32: string, code: unknown, lastStep: number | null, now: Date): number | null {
  if (typeof code !== "string" || !/^\d{6}$/.test(code.replace(/\s/g, ""))) return null;
  const totp = new TOTP({ algorithm: "SHA1", digits: 6, period: PERIOD, secret: Secret.fromBase32(secretBase32) });
  const delta = totp.validate({ token: code.replace(/\s/g, ""), timestamp: now.getTime(), window: 1 });
  if (delta === null) return null;
  const step = Math.floor(now.getTime() / 1000 / PERIOD) + delta;
  if (lastStep !== null && step <= lastStep) return null;
  return step;
}

/** For tests and the dev seed only. */
export function totpCodeAt(secretBase32: string, at: Date): string {
  return new TOTP({ algorithm: "SHA1", digits: 6, period: PERIOD, secret: Secret.fromBase32(secretBase32) }).generate({ timestamp: at.getTime() });
}
