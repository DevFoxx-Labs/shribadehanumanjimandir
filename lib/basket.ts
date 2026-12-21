"use client";

import { useSyncExternalStore } from "react";

/**
 * The Seva basket on this device (Plan D4, PRD BASKET-05): localStorage `rd-basket`, set only
 * when the devotee adds something, dropped after 24 hours, never sent anywhere except to price
 * it. It holds what was chosen, never a price: every amount shown or paid comes from the server.
 * Listed in the Cookie Policy.
 */
export const BASKET_KEY = "rd-basket";
export const BASKET_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_LINES = 20;

export type BasketLine = { kind: "seva" | "prasad" | "daan"; ref: string; qty: number; details?: Record<string, unknown> };
type Stored = { v: 1; savedAt: number; lines: BasketLine[] };

const EMPTY: readonly BasketLine[] = Object.freeze([]);
const listeners = new Set<() => void>();
let cache: { raw: string | null; lines: readonly BasketLine[] } = { raw: null, lines: EMPTY };

function readRaw(): string | null {
  try {
    return localStorage.getItem(BASKET_KEY);
  } catch {
    return null;
  }
}

function parse(raw: string | null): readonly BasketLine[] {
  if (!raw) return EMPTY;
  try {
    const s = JSON.parse(raw) as Stored;
    if (s?.v !== 1 || !Array.isArray(s.lines) || Date.now() - s.savedAt > BASKET_TTL_MS) return EMPTY;
    return s.lines.slice(0, MAX_LINES);
  } catch {
    return EMPTY;
  }
}

function snapshot(): readonly BasketLine[] {
  const raw = readRaw();
  if (raw !== cache.raw) cache = { raw, lines: parse(raw) };
  return cache.lines;
}

function write(lines: BasketLine[]): void {
  try {
    if (lines.length === 0) localStorage.removeItem(BASKET_KEY);
    else localStorage.setItem(BASKET_KEY, JSON.stringify({ v: 1, savedAt: Date.now(), lines: lines.slice(0, MAX_LINES) } satisfies Stored));
  } catch {
    // Storage blocked: the basket can't be kept on this device.
  }
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  const onStorage = (e: StorageEvent) => e.key === BASKET_KEY && fn();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    window.removeEventListener("storage", onStorage);
  };
}

export function useBasket(): readonly BasketLine[] {
  return useSyncExternalStore(subscribe, snapshot, () => EMPTY);
}

/**
 * Adds a line (Phase E/F/G "add to basket" buttons call this). Same kind+ref+details → quantity
 * grows, except for a puja booking or a donation: those are always one unit (the server refuses
 * qty > 1), so adding the identical line again (a double tap) changes nothing.
 */
export function addToBasket(line: BasketLine): void {
  const lines = [...snapshot()];
  const same = lines.findIndex((l) => l.kind === line.kind && l.ref === line.ref && JSON.stringify(l.details ?? null) === JSON.stringify(line.details ?? null));
  if (same >= 0 && (line.kind === "seva" || line.kind === "daan")) return;
  if (same >= 0) lines[same] = { ...lines[same], qty: Math.min(100, lines[same].qty + line.qty) };
  else lines.push(line);
  write(lines);
}

export function setLineQty(index: number, qty: number): void {
  const lines = [...snapshot()];
  if (!lines[index]) return;
  if (qty <= 0) lines.splice(index, 1);
  else lines[index] = { ...lines[index], qty: Math.min(100, Math.floor(qty)) };
  write(lines);
}

export function removeLine(index: number): void {
  setLineQty(index, 0);
}

export function clearBasket(): void {
  write([]);
}
