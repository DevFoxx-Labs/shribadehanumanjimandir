/**
 * Who may do what (PRD ADM-10, Plan C2): one table, checked on the server in every service
 * function, never only in the UI. Deny by default: an unknown role or action is refused.
 */
export const staffRoles = ["admin", "content_editor", "temple_staff", "seva_manager", "prasad_manager", "accounts", "pujari"] as const;
export type StaffRole = (typeof staffRoles)[number];

export const actions = ["notice.publish", "crowd.update", "shringar.publish", "timings.override", "utsav.dates", "audit.view", "staff.manage", "seva.manage", "booking.view", "booking.perform", "booking.checkin", "booking.cancel", "daan.manage", "ledger.view", "ledger.export", "receipt.cancel", "prasad.manage", "prasad.orders", "prasad.cancel", "prasad.pickup", "live.manage", "events.manage", "tenbe.manage"] as const;
export type Action = (typeof actions)[number];

const grants: Record<StaffRole, readonly Action[]> = {
  admin: actions,
  content_editor: ["notice.publish", "utsav.dates"],
  temple_staff: ["notice.publish", "crowd.update", "shringar.publish", "timings.override", "booking.checkin", "prasad.pickup", "live.manage", "events.manage"],
  // Phase E: sevas and bookings.
  seva_manager: ["seva.manage", "booking.view", "booking.perform", "booking.checkin", "booking.cancel", "events.manage"],
  /** Phase G: products, stock, delivery settings, pincodes, orders, dispatch, pickup, cancel + refund. */
  prasad_manager: ["prasad.manage", "prasad.orders", "prasad.cancel", "prasad.pickup"],
  /**
   * Sees bookings and issues office refunds; never edits sevas or prices. Phase F: donation
   * purposes, the ledger, exports (PAN inside) and receipt cancellation (a reversing entry).
   * Phase I: records the Form 10BD filing and attaches donors' portal-made Form 10BE PDFs.
   */
  accounts: ["booking.view", "booking.cancel", "daan.manage", "ledger.view", "ledger.export", "receipt.cancel", "prasad.cancel", "tenbe.manage"],
  /** The worksheet: names to recite, mark done, upload proof, check devotees in. */
  pujari: ["booking.view", "booking.perform", "booking.checkin"],
};

export function isRole(value: unknown): value is StaffRole {
  return typeof value === "string" && (staffRoles as readonly string[]).includes(value);
}

export function can(role: unknown, action: unknown): boolean {
  if (!isRole(role) || typeof action !== "string") return false;
  return (grants[role] as readonly string[]).includes(action);
}

export class ForbiddenError extends Error {
  constructor(action: string) {
    super(`not allowed: ${action}`);
    this.name = "ForbiddenError";
  }
}

export function assertCan(role: unknown, action: Action): void {
  if (!can(role, action)) throw new ForbiddenError(action);
}
