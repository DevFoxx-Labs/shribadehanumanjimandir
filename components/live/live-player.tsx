"use client";

import { PlayIcon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { Icon } from "@/components/icon";
import { livePageText as t } from "@/content/commerce/khata-text";
import type { Locale } from "@/lib/i18n";

/**
 * Click-to-load facade (Plan H5, DARSHAN-12): nothing from YouTube loads until the tap. The box
 * keeps its 16:9 size before and after (no layout shift); the URL comes from the server.
 */
export function LivePlayer({ locale, embed }: { locale: Locale; embed: string | null }) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="grid gap-2">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl bg-linear-to-br from-maroon-dark via-maroon to-maroon-dark">
        {embed && playing ? (
          <iframe
            src={embed}
            title={t.frameTitle[locale]}
            className="absolute inset-0 size-full border-0"
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
          />
        ) : embed ? (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-on-dark focus-visible:outline-4 focus-visible:outline-gold-light"
          >
            <span className="flex size-20 items-center justify-center rounded-full bg-sindoor shadow-lg">
              <Icon icon={PlayIcon} size={36} className="text-white" />
            </span>
            <span className="font-head text-[20px] font-bold text-gold-light">{t.play[locale]}</span>
          </button>
        ) : (
          <p className="absolute inset-0 flex items-center justify-center p-6 text-center text-[16px] text-on-dark">{t.offline[locale]}</p>
        )}
      </div>
      {embed ? <p className="text-[13.5px] leading-[1.55] text-rd-muted">{t.consent[locale]}</p> : null}
    </div>
  );
}
