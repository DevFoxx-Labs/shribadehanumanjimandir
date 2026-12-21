"use client";

import { useRouter } from "next/navigation";
import { PhoneSignIn } from "@/components/commerce/phone-sign-in";
import type { Locale } from "@/lib/i18n";

/** Sign-in on /khata: the shared mobile + code step; the server page re-renders signed in. */
export function KhataSignIn({ locale, termsHref, privacyHref }: { locale: Locale; termsHref: string; privacyHref: string }) {
  const router = useRouter();
  return <PhoneSignIn locale={locale} signedIn={null} termsHref={termsHref} privacyHref={privacyHref} onChange={() => router.refresh()} />;
}

/** Sign-out on /khata. */
export function KhataSignOut({ locale, masked }: { locale: Locale; masked: string }) {
  const router = useRouter();
  return <PhoneSignIn locale={locale} signedIn={masked} termsHref="" privacyHref="" onChange={() => router.refresh()} />;
}
