# Runbook: personal data breach (Plan H6)

For the trust's Grievance Officer, the portal's technical lead and whoever is on call.
This is an operational checklist, **not legal advice**: the trust's lawyer must review it
before launch (docs/owner-todo.md). Legal basis: DPDP Act 2023 s.8(6) and the DPDP Rules 2025
(breach intimation to the Data Protection Board of India and to each affected Data Principal).
Also check CERT-In's directions (report certain cyber incidents within 6 hours).

## What counts as a breach

Any unauthorised processing, or accidental disclosure, acquisition, sharing, use, alteration,
destruction or loss of access to personal data that compromises its confidentiality,
integrity or availability. Examples for this portal:

- a database dump, backup or log with devotee rows reaches someone outside the trust;
- someone signs in as a devotee or staff member they are not (session theft, OTP abuse);
- a receipt, bill, proof or pickup link is reachable by people it was not sent to at scale;
- a processor (Razorpay, MSG91, Resend, AiSensy, Cloudflare R2, the host, the DB provider)
  reports an incident affecting our data;
- ransomware or deletion makes the data unavailable.

## First hour: contain

1. **Write it down.** Open an incident note (time in IST, who noticed, how, what is affected).
   Keep every step with a time. Never paste personal data into chat tools or tickets: use row
   counts and IDs.
2. **Stop the bleeding**, using the fail-closed switches (no deploy needed):
   - money modules: `FEATURE_SEVA_BOOKING`, `FEATURE_DONATIONS`, `FEATURE_PRASAD_SHOP` → `false`
     (checkout, khata and webhook then 404);
   - admin: `FEATURE_ADMIN=false`;
   - reminders: `FEATURE_AARTI_REMINDERS=false`; live: `FEATURE_LIVE_DARSHAN=false`.
3. **Cut access:** revoke the leaked credential (see rotation below), end sessions
   (`delete from devotee_sessions` / `staff_sessions` on the affected scope, through the DB
   runbook and with a backup first), and block the attacking IPs at the CDN/WAF.
4. **Preserve evidence:** take a snapshot of the DB and logs **before** any clean-up. Do not
   wipe or rewrite the audit log (it is append-only by design).

## Rotation (whatever may have leaked)

| Secret | Effect of rotating |
|---|---|
| `AUTH_ENCRYPTION_KEY` | Only if it leaked. Every sealed TOTP secret and sealed PAN becomes unreadable: staff set up 2FA again (docs/runbooks/database.md), and full PANs are lost (last 4 stay), so ask those donors again before the Form 10BD export. There is no re-seal tool yet (docs/known-gaps.md). |
| `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` | Rotate in the Razorpay dashboard, then env. |
| `MSG91_*`, `RESEND_API_KEY`, `AISENSY_*` | Rotate in each console, then env. |
| `R2_*` | New key pair in Cloudflare; old proofs stay private. |
| `CRON_SECRET` | Update the scheduler too. |
| `VAPID_PRIVATE_KEY` | Every browser subscription stops working; devotees turn push on again. |
| `DATABASE_URL` password | Rotate at the provider. |

## Within 72 hours: assess and notify

1. **Scope:** which tables and fields, how many devotees, which period. Use counts only.
   Personal data here can include: mobile numbers, names, emails, addresses, sankalp names,
   gotra, wishes, PAN (sealed; last 4 shown), donation and order history, push endpoints.
2. **Tell the Data Protection Board of India**, through the Board's portal or the method it
   prescribes: an initial intimation **without delay**, then the detailed report **within
   72 hours** of becoming aware (nature, extent, timing, location, likely impact, measures
   taken, findings on the cause, the person responsible for the reply).
3. **Tell every affected devotee without delay**, in Hindi and English, by the channel we
   already use with them (SMS/email/WhatsApp, transactional): what happened, when, what data,
   the likely consequences, what we did, what they should do (for example: watch for calls
   asking for an OTP; we never ask for one), and the Grievance Officer's contact.
4. **Processors:** if the breach is at a processor, get its written report and keep it.
5. **CERT-In:** if the incident is a reportable type, report within 6 hours.

## Afterwards

- Root cause, fix, and a regression test; a CHANGELOG entry and known-gaps update.
- Re-enable the switches only after the fix is deployed and verified (`pnpm verify`).
- Keep the incident record (who/what/when/notifications sent) for at least as long as the
  consent records: it is the proof that we complied.

## Contacts (fill in; never commit real phone numbers here)

| Role | Where to find |
|---|---|
| Grievance Officer | `GRIEVANCE_OFFICER_NAME` / `GRIEVANCE_OFFICER_EMAIL` env (shown on /legal/grievance) |
| Technical lead | owner's private contact list |
| Hosting / DB / R2 support | provider consoles (MFA required) |
| Data Protection Board of India | the Board's official site |
