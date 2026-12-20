"use client";

import { useSyncExternalStore } from "react";

/*
 * One shared 1-second clock for every live widget (top strip, TodayCard, timing "अभी",
 * countdowns). Server render and hydration see `null`, so prerendered HTML never
 * contains a stale time and hydration never mismatches; the first client tick fills it in.
 */

let now = 0;
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) {
    now = Date.now();
    timer = setInterval(() => {
      now = Date.now();
      listeners.forEach((l) => l());
    }, 1000);
    queueMicrotask(() => listeners.forEach((l) => l()));
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

const getSnapshot = () => (now === 0 ? null : now);
const getServerSnapshot = () => null;

/** Current time, ticking every second on the client; `null` on the server / before the first tick. */
export function useNow(): Date | null {
  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return value === null ? null : new Date(value);
}
