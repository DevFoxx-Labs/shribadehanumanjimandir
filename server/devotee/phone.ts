/** Indian mobile numbers only (PRD ACC-10: SMS OTP via a DLT-registered Indian sender). */
export function normalisePhone(input: unknown): string | null {
  if (typeof input !== "string" || input.length > 24) return null;
  let digits = input.replace(/[\s\-().]/g, "");
  if (digits.startsWith("+91")) digits = digits.slice(3);
  else if (/^91\d{10}$/.test(digits)) digits = digits.slice(2);
  else if (/^0\d{10}$/.test(digits)) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? `+91${digits}` : null;
}

/** "+91 98xxxxxx10": for screens and logs that must not hold the full number. */
export function maskPhone(phone: string): string {
  return `${phone.slice(0, 3)} ${phone.slice(3, 5)}xxxxxx${phone.slice(-2)}`;
}
