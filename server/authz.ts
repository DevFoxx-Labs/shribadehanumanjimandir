/**
 * Who may do what (PRD ADM-10, Plan C2): one table, checked on the server in every service
 * function, never only in the UI. Deny by default: an unknown role or action is refused.
 */
export const staffRoles = ["admin", "content_editor", "temple_staff", "seva_manager", "prasad_manager", "accounts", "pujari"] as const;
export type StaffRole = (typeof staffRoles)[number];

export const actions = ["notice.publish", "crowd.update", "shringar.publish", "timings.override", "utsav.dates", "audit.view", "staff.manage"] as const;
export type Action = (typeof actions)[number];

const grants: Record<StaffRole, readonly Action[]> = {
  admin: actions,
  content_editor: ["notice.publish", "utsav.dates"],
  temple_staff: ["notice.publish", "crowd.update", "shringar.publish", "timings.override"],
  // Phase D–G modules (bookings, prasad, donations) add their actions here; nothing yet.
  seva_manager: [],
  prasad_manager: [],
  accounts: [],
  pujari: [],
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
