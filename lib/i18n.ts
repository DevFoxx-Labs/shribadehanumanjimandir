/**
 * i18n (PRD GLB-05): Hindi is the default at `/…`, English lives at `/en/…`.
 * No i18n library — two locales, static pages, and a typed dictionary per locale
 * (messages/hi.ts, messages/en.ts). Every content item carries both languages.
 */
import { en } from "@/messages/en";
import { hi, type Messages } from "@/messages/hi";

export const locales = ["hi", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "hi";

/** A value in both languages. */
export type Localized<T = string> = Record<Locale, T>;

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

/** Same page in the given locale: ("en", "/darshan") → "/en/darshan"; ("hi", "/darshan") → "/darshan". */
export function localePath(locale: Locale, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** `alternates` for page metadata: canonical + hreflang hi/en + x-default (Hindi). */
export function localeAlternates(locale: Locale, path: string) {
  return {
    canonical: localePath(locale, path),
    languages: {
      "hi-IN": localePath("hi", path),
      "en-IN": localePath("en", path),
      "x-default": localePath("hi", path),
    },
  };
}

export const ogLocale: Record<Locale, string> = { hi: "hi_IN", en: "en_IN" };

export function getMessages(locale: Locale): Messages {
  return locale === "en" ? en : hi;
}

export function t<T>(value: Localized<T>, locale: Locale): T {
  return value[locale];
}
