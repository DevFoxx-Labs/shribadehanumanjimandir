"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { requestOtpAction, signOutDevoteeAction, verifyOtpAction, type Fail } from "@/app/tokri/actions";
import { Button } from "@/components/ui/button";
import { checkoutText as t, errorText, fill } from "@/content/commerce/text";
import type { Locale } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const input = "h-12 w-full rounded-xl border border-rd-line bg-white px-3.5 text-[16px] text-rd-ink focus:outline-2 focus:outline-sindoor";

export function otpError(f: Fail, locale: Locale, itemTitle?: string): string {
  const text = errorText[f.error]?.[locale] ?? errorText.generic[locale];
  return fill(text, { s: f.retryAfter ?? 30, item: itemTitle ?? "" });
}

/**
 * Mobile + one-time code sign-in (PRD ACC-10), shared by checkout and "My khata". The server
 * does all the checks (rate limits, hashed single-use codes, attempts); this only collects the
 * number and the code. Signing in records the account notice in the consent ledger (server).
 * The "by continuing you agree" line sits next to the button (global DPDP rule §2).
 */
export function PhoneSignIn({ locale, signedIn, termsHref, privacyHref, onChange }: { locale: Locale; signedIn: string | null; termsHref: string; privacyHref: string; onChange: (masked: string | null) => void }) {
  const [pending, start] = useTransition();
  const [phone, setPhone] = useState("");
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [error, setError] = useState<string | null>(null);
  const verifying = useRef(false);

  useEffect(() => {
    if (!codeSentTo || resendAt <= Date.now()) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [codeSentTo, resendAt]);

  const verify = (value: string) => {
    if (verifying.current || !/^\d{6}$/.test(value)) return;
    verifying.current = true;
    setError(null);
    start(async () => {
      const r = await verifyOtpAction(phone, value);
      verifying.current = false;
      if (r.ok) {
        setCodeSentTo(null);
        setCode("");
        onChange(r.masked);
      } else setError(otpError(r, locale));
    });
  };

  // WebOTP (Android Chrome): fills the code from the SMS when the template ends with "@<domain> #<code>".
  useEffect(() => {
    if (!codeSentTo || !("OTPCredential" in window)) return;
    const ac = new AbortController();
    (navigator.credentials.get({ otp: { transport: ["sms"] }, signal: ac.signal } as CredentialRequestOptions) as Promise<(Credential & { code?: string }) | null>)
      .then((cred) => {
        if (cred?.code) {
          setCode(cred.code);
          verify(cred.code);
        }
      })
      .catch(() => {});
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeSentTo]);

  const sendCode = () => {
    setError(null);
    start(async () => {
      const r = await requestOtpAction(phone);
      if (r.ok) {
        setCodeSentTo(r.masked);
        setResendAt(Date.now() + r.resendAfter * 1000);
        setNow(Date.now());
      } else setError(otpError(r, locale));
    });
  };

  const resendLeft = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const agree = t.agreeNotice[locale].split(/(\{terms\}|\{privacy\})/).map((part, i) =>
    part === "{terms}" ? (
      <Link key={i} href={termsHref} className="font-semibold text-sindoor-dark underline">
        {t.terms[locale]}
      </Link>
    ) : part === "{privacy}" ? (
      <Link key={i} href={privacyHref} className="font-semibold text-sindoor-dark underline">
        {t.privacy[locale]}
      </Link>
    ) : (
      part
    ),
  );

  return (
    <div className="grid gap-3">
      {signedIn ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[16px]">
            {t.signedInAs[locale]} <strong>{signedIn}</strong>
          </p>
          <button type="button" className="min-h-11 text-[15px] font-semibold text-sindoor-dark underline" onClick={() => start(async () => void (await signOutDevoteeAction(), onChange(null)))}>
            {t.signOut[locale]}
          </button>
        </div>
      ) : codeSentTo ? (
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            verify(code);
          }}
        >
          <p className="text-[15px] text-rd-ink-2">
            {t.codeSentTo[locale]} <strong>{codeSentTo}</strong>
          </p>
          <label className="grid gap-1.5">
            <span className="text-[14.5px] font-semibold">{t.codeLabel[locale]}</span>
            <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required className={cn(input, "max-w-56 text-center font-mono text-[22px] tracking-[0.4em]")} />
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" disabled={pending || code.length !== 6}>
              {t.verify[locale]}
            </Button>
            <button type="button" disabled={pending || resendLeft > 0} onClick={sendCode} className="min-h-11 text-[15px] font-semibold text-sindoor-dark underline disabled:no-underline disabled:opacity-60">
              {resendLeft > 0 ? fill(t.resendIn[locale], { s: resendLeft }) : t.resend[locale]}
            </button>
            <button type="button" onClick={() => setCodeSentTo(null)} className="min-h-11 text-[15px] text-rd-ink-2 underline">
              {t.changePhone[locale]}
            </button>
          </div>
        </form>
      ) : (
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            sendCode();
          }}
        >
          <label className="grid gap-1.5">
            <span className="text-[14.5px] font-semibold">{t.phoneLabel[locale]}</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} required className={cn(input, "max-w-72")} />
            <span className="text-[13.5px] text-rd-muted">{t.phoneHint[locale]}</span>
          </label>
          <Button type="submit" disabled={pending} className="justify-self-start">
            {t.sendCode[locale]}
          </Button>
          <p className="text-[14px] text-rd-ink-2">{agree}</p>
        </form>
      )}
      {error ? (
        <p role="alert" aria-live="polite" className="rounded-xl bg-peach px-3.5 py-2.5 text-sindoor-dark">
          {error}
        </p>
      ) : null}
    </div>
  );
}
