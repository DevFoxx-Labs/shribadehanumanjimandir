import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { ramdootFontVars } from "@/lib/ramdoot-fonts";
import { cn } from "@/lib/utils";

/**
 * Root of every Ramdoot page: cream theme (light colour-scheme), Ramdoot fonts and the
 * page language. The <html> element is lang="hi" (default); English pages override here.
 */
export function RamdootShell({ locale, children, className }: { locale: Locale; children: ReactNode; className?: string }) {
  return (
    <div lang={locale} className={cn("rd-root flex min-h-dvh flex-col", ramdootFontVars, className)}>
      {children}
    </div>
  );
}
