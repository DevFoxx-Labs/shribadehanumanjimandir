/** Staff passwords: Argon2id with OWASP parameters (m = 19 MiB, t = 2, p = 1). */
import { hash, verify } from "@node-rs/argon2";

const params = { algorithm: 2 /* Argon2id */, memoryCost: 19456, timeCost: 2, parallelism: 1 } as const;

export const passwordRules = { min: 12, max: 128 };

export function passwordProblem(password: unknown): string | null {
  if (typeof password !== "string") return "password required";
  if (password.length < passwordRules.min) return `at least ${passwordRules.min} characters`;
  if (password.length > passwordRules.max) return `at most ${passwordRules.max} characters`;
  return null;
}

export function hashPassword(password: string): Promise<string> {
  return hash(password, params);
}

export async function verifyPassword(stored: string, password: string): Promise<boolean> {
  try {
    return await verify(stored, password);
  } catch {
    return false;
  }
}

/** Spends the same time as a real check when the account doesn't exist (no user enumeration). */
let dummy: Promise<string> | null = null;
export async function burnPasswordCheck(password: string): Promise<void> {
  dummy ??= hash("dummy-password-for-timing", params);
  await verifyPassword(await dummy, password);
}
