/**
 * The catalogue contract (Plan D4): the ONLY place a line's price comes from. Each money module
 * registers one entry for its line kind (seva → Phase E, daan → F, prasad → G). The Next layer
 * passes only the entries of modules that are switched on (lib/server/catalog.ts), so a line of a
 * switched-off module can't be priced, quoted or paid.
 */
import type { Tx } from "../audit.ts";
import type { Db } from "../db/client.ts";

export type LineKind = "seva" | "prasad" | "daan";

/** What the client may send for a line: never a price. */
export type LineInput = { kind: string; ref: string; qty: number; details?: unknown };

export type PricedLine = {
  kind: LineKind;
  ref: string;
  titleHi: string;
  titleEn: string;
  unitPaise: number;
  qty: number;
  /** Capacity pool to hold while unpaid (a puja slot, a stock batch); null = unlimited. */
  poolKey: string | null;
  /** A delivery item or an 80G receipt needs a postal address (PRD §9 minimisation). */
  needsAddress: boolean;
  /** Line details after the entry's own validation (sankalp names, slot, gift note). */
  details: Record<string, unknown> | null;
};

export type Address = { name: string; line1: string; line2?: string | null; city: string; state: string; pincode: string };

export interface CatalogEntry {
  kind: LineKind;
  /** Re-prices and re-validates one line from the database. Throws InputError when unavailable. */
  price(db: Db | Tx, line: LineInput, now: Date): Promise<PricedLine>;
  /**
   * Lines the server adds by itself after pricing the devotee's lines (Phase G: the delivery
   * fee). The client never sends these; a client line with the same ref is refused by price().
   */
  extras?(db: Db | Tx, priced: readonly PricedLine[], now: Date): Promise<PricedLine[]>;
  /** Checks the checkout address for this module's lines (Phase G: the pincode is served). */
  checkAddress?(db: Db | Tx, priced: readonly PricedLine[], address: Address | null): Promise<void>;
}

export type Catalog = ReadonlyMap<string, CatalogEntry>;

export function makeCatalog(entries: readonly CatalogEntry[]): Catalog {
  return new Map(entries.map((e) => [e.kind, e]));
}
