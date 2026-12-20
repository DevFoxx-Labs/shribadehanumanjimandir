"use client";

import { useState, useSyncExternalStore, type CSSProperties } from "react";
import { ReaderToolbar, type TextSize } from "@/components/ramdoot/reader-toolbar";
import { VerseCard, type ReaderMode } from "@/components/ramdoot/verse-card";
import type { Locale, Localized } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Messages } from "@/messages/hi";

const sizeScale: Record<TextSize, number> = { md: 1, lg: 1.125, xl: 1.25 };
const noopSubscribe = () => () => {};

/**
 * Verse-by-verse reader (PRD PATH-02): mode (text + meaning / text only / English meaning),
 * A− / A+, night mode and share. Every verse is in the server-rendered HTML; the state is
 * in memory only (nothing stored on the device). No audio until owned recordings exist (PATH-03).
 */
export function PathReader({
  locale,
  m,
  verses,
}: {
  locale: Locale;
  m: Messages;
  verses: { kind: Localized<string>; lines: readonly string[]; meaning: Localized<string> }[];
}) {
  const [mode, setMode] = useState<ReaderMode>(locale === "en" ? "english" : "meaning");
  const [size, setSize] = useState<TextSize>("md");
  const [night, setNight] = useState(false);
  // false on the server and during hydration, then the real value: no hydration mismatch.
  const canShare = useSyncExternalStore(noopSubscribe, () => "share" in navigator, () => false);
  return (
    <div className={cn("rounded-[22px] transition-colors", night && "bg-brown p-3 sm:p-5")}>
      <ReaderToolbar
        mode={mode}
        onModeChange={setMode}
        size={size}
        onSizeChange={setSize}
        night={night}
        onNightChange={setNight}
        onShare={canShare ? () => navigator.share({ title: document.title, url: location.href }).catch(() => {}) : undefined}
        m={m}
      />
      <div className="mt-5 grid gap-4 pl-3.5" style={{ zoom: sizeScale[size] } as CSSProperties}>
        {verses.map((v, i) => (
          <VerseCard
            key={i}
            n={i + 1}
            kind={v.kind[locale]}
            lines={v.lines}
            meaning={mode === "english" ? v.meaning.en : v.meaning[locale]}
            meaningLabel={mode === "english" ? "Meaning:" : m.reader.meaning}
            mode={mode}
            night={night}
          />
        ))}
      </div>
    </div>
  );
}
