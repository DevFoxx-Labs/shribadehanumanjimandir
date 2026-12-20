import type { ReactNode } from "react";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/**
 * Root of every Ramdoot page: cream theme and the page language. Fonts are set on <html>
 * (app/layout.tsx). <html> is lang="hi"; English pages override it here.
 * The saved text size is restored on <html> by the root layout (TextSizeControl).
 */
export function RamdootShell({ locale, children, className }: { locale: Locale; children: ReactNode; className?: string }) {
  return (
    <div lang={locale} className={cn("rd-root flex min-h-dvh flex-col", className)}>
      {children}
    </div>
  );
}
