"use client";

import { useEffect, useRef, useState } from "react";
import { naamChallengeAction, naamMineAction, naamPageAction, type NaamResult } from "@/app/ram-naam/actions";
import { Button } from "@/components/ui/button";
import { fill } from "@/content/commerce/text";
import { NAAM_PER_PAGE, nextMilestone, ramNaamText as t } from "@/content/temple/ram-naam";
import { formatNumber } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Phase = "writing" | "saving" | "done" | "error";
type ErrorKey = Exclude<NaamResult, { ok: true }>["error"];

function zeroBits(bytes: Uint8Array): number {
  let n = 0;
  for (const b of bytes) {
    if (b === 0) {
      n += 8;
      continue;
    }
    return n + Math.clz32(b) - 24;
  }
  return n;
}

/**
 * The proof-of-work (owner decision: own PoW, no third party). Runs while the devotee writes:
 * batches of async SubtleCrypto digests, so the main thread stays free between them (INP).
 */
async function solve(token: string, signal: AbortSignal): Promise<string> {
  const bits = Number(token.split(".")[2]);
  const enc = new TextEncoder();
  for (let base = 0; base < 1e12; base += 64) {
    if (signal.aborted) throw new Error("aborted");
    const digests = await Promise.all(Array.from({ length: 64 }, (_, i) => crypto.subtle.digest("SHA-256", enc.encode(`${token}:${base + i}`))));
    const hit = digests.findIndex((d) => zeroBits(new Uint8Array(d)) >= bits);
    if (hit >= 0) return String(base + hit);
  }
  throw new Error("unsolved");
}

/** RAM-02: tap or type "राम" to fill a page of 108; a full page is counted once, on the server. */
export function RamNaamLekhan({ locale, initialSitePages, accounts }: { locale: Locale; initialSitePages: number | null; accounts: boolean }) {
  const [count, setCount] = useState(0);
  const [visit, setVisit] = useState(0);
  const [phase, setPhase] = useState<Phase>("writing");
  const [error, setError] = useState<ErrorKey | null>(null);
  const [sitePages, setSitePages] = useState(initialSitePages);
  const [mine, setMine] = useState<number | null>(null);
  const [typed, setTyped] = useState("");
  const work = useRef<{ token: Promise<string | null>; solution: Promise<string | null>; abort: AbortController } | null>(null);

  useEffect(() => {
    if (!accounts) return;
    let live = true;
    naamMineAction()
      .then((p) => live && setMine(p))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [accounts]);

  /** First name of a page: fetch its challenge and start the work in the background. */
  const begin = () => {
    if (work.current) return;
    const abort = new AbortController();
    const token = naamChallengeAction()
      .then((r) => (r.ok ? r.token : null))
      .catch(() => null);
    const solution = token.then((tk) => (tk ? solve(tk, abort.signal).catch(() => null) : null));
    work.current = { token, solution, abort };
  };

  const submit = async () => {
    setPhase("saving");
    setError(null);
    const w = work.current;
    const [token, solution] = w ? await Promise.all([w.token, w.solution]) : [null, null];
    let r: NaamResult;
    try {
      r = token && solution ? await naamPageAction({ token, solution }) : { ok: false, error: "generic" };
    } catch {
      r = { ok: false, error: "generic" };
    }
    if (r.ok) {
      setSitePages(r.sitePages);
      if (r.myPages !== null) setMine(r.myPages);
      setPhase("done");
    } else {
      setError(r.error);
      setPhase("error");
    }
  };

  const add = (n: number) => {
    if (phase !== "writing" || n <= 0) return;
    begin();
    const next = Math.min(NAAM_PER_PAGE, count + n);
    setVisit((v) => v + (next - count));
    setCount(next);
    if (next === NAAM_PER_PAGE) void submit();
  };

  const newPage = () => {
    work.current?.abort.abort();
    work.current = null;
    setCount(0);
    setError(null);
    setPhase("writing");
  };

  const onType = (value: string) => {
    const re = /राम|ram/gi;
    let found = 0;
    let last = 0;
    for (let m = re.exec(value); m; m = re.exec(value)) {
      found++;
      last = m.index + m[0].length;
    }
    setTyped(found ? value.slice(last) : value.slice(-12));
    add(found);
  };

  const mineNaam = mine === null ? null : mine * NAAM_PER_PAGE;
  const milestone = mineNaam === null ? null : nextMilestone(mineNaam);
  const reached = mineNaam !== null && phase === "done" ? [1_008, 11_000, 1_08_000].find((m) => mineNaam >= m && mineNaam - NAAM_PER_PAGE < m) : undefined;

  return (
    <div className="grid gap-5">
      <div className="rd-card grid gap-4 p-4 sm:p-6">
        <p aria-live="polite" className="text-center font-head text-[20px] font-bold text-maroon tabular-nums">
          {fill(t.progress[locale], { n: count })}
        </p>
        <div aria-hidden className="grid grid-cols-9 gap-1 rounded-xl border border-gold/50 bg-paper p-2 sm:grid-cols-12">
          {Array.from({ length: NAAM_PER_PAGE }, (_, i) => (
            <span
              key={i}
              className={cn(
                "flex aspect-square items-center justify-center rounded-md font-sacred text-[12px] sm:text-[14px]",
                i < count ? "bg-peach text-sindoor-dark" : "bg-white/60 text-transparent",
              )}
            >
              राम
            </span>
          ))}
        </div>

        {phase === "writing" ? (
          <>
            <Button size="lg" className="h-16 w-full font-sacred text-[28px]" onClick={() => add(1)} aria-label={t.writeLabel[locale]}>
              {t.write[locale]}
            </Button>
            <label className="grid gap-1.5">
              <span className="text-[14px] text-rd-ink-2">{t.typeLabel[locale]}</span>
              <input
                value={typed}
                onChange={(e) => onType(e.target.value)}
                lang="hi"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                maxLength={200}
                className="h-12 w-full rounded-xl border border-rd-line bg-white px-3.5 font-sacred text-[18px] text-rd-ink focus:outline-2 focus:outline-sindoor"
              />
            </label>
          </>
        ) : null}

        {phase === "saving" ? (
          <p role="status" className="text-center text-[15.5px] text-rd-ink-2">
            {t.saving[locale]}
          </p>
        ) : null}
        {phase === "done" ? (
          <div className="grid gap-3 text-center">
            <p role="status" className="rounded-xl bg-[#e9f4ec] px-3.5 py-2.5 font-semibold text-tulsi">
              {t.pageDone[locale]}
            </p>
            {reached ? <p className="font-head text-[18px] font-bold text-sindoor-dark">{fill(t.reached[locale], { m: formatNumber(reached) })}</p> : null}
            <Button size="lg" variant="outline" onClick={newPage}>
              {t.newPage[locale]}
            </Button>
          </div>
        ) : null}
        {phase === "error" && error ? (
          <div className="grid gap-3">
            <p role="alert" className="rounded-xl bg-peach px-3.5 py-2.5 text-[15px] text-sindoor-dark">
              {t.errors[error][locale]}
            </p>
            {error === "generic" || error === "throttled" ? (
              <Button size="lg" onClick={() => void submit()}>
                {t.retry[locale]}
              </Button>
            ) : (
              <Button size="lg" variant="outline" onClick={newPage}>
                {t.newPage[locale]}
              </Button>
            )}
          </div>
        ) : null}

        <p className="text-center text-[14.5px] text-rd-ink-2">{fill(t.thisVisit[locale], { n: formatNumber(visit) })}</p>
        {mineNaam !== null ? (
          <p className="text-center text-[14.5px] text-rd-ink-2">
            {fill(t.mine[locale], { n: formatNumber(mineNaam) })}
            {milestone ? <span className="block text-[13.5px] text-rd-muted">{fill(t.milestone[locale], { m: formatNumber(milestone) })}</span> : null}
          </p>
        ) : null}
        <p className="text-center text-[13px] leading-[1.55] text-rd-muted">{t.saveNote[locale]}</p>
      </div>

      {sitePages !== null ? (
        <div className="flex items-center justify-center gap-4 rounded-[14px] border border-marigold/40 bg-maroon px-4 py-4 text-on-dark">
          <b className="font-head text-[28px] font-bold text-marigold tabular-nums">{formatNumber(sitePages * NAAM_PER_PAGE)}</b>
          <span className="text-[14.5px] font-medium">
            {t.site[locale]}
            <br />
            {t.siteUnit[locale]}
          </span>
        </div>
      ) : null}
    </div>
  );
}
