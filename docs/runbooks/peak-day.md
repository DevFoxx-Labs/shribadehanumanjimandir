# Runbook: peak days (Plan H7)

For the technical lead and temple office staff on Hanuman Jayanti, Bada Mangal, Magh Mela
snan days, every Tuesday and Saturday, and any day the stream or a festival is announced.

## The week before

1. **Load test on staging**, never on production (the scripts refuse other hosts):
   ```
   LOADTEST_ALLOWED_HOSTS=staging.example.org BASE_URL=https://staging.example.org \
     node scripts/loadtest.mjs --rps 250 --seconds 120          # ≈ 50× a normal day's content peak
   BENCH_ALLOWED_HOSTS=<staging-db-host> DATABASE_URL=<staging url> \
     node --import <ts loader> scripts/bench-checkout.ts --per-minute 200 --minutes 3
   ```
   Pass = content p95 ≤ 800 ms with < 1 % errors; checkout: no oversell, no unexpected errors.
   Pick `--rps` from the real traffic of the last festival (hosting analytics) × 50, not a
   guess. Record the numbers in `changes/CHANGELOG.md`.
2. **Timings:** enter the festival's changed hours and closures in `/admin/timings` (they
   feed the site, the calendar files and the aarti reminders). Check `/darshan` and `/live`.
3. **Capacity:** set each seva's places for the day in `/admin/seva`; set prasad stock in
   `/admin/prasad`. The database never lets more be booked than the capacity.
4. **Live:** the YouTube ID in `/admin/live` (a scheduled stream's video ID, or the channel ID).
   Watch it on `/live` on a phone.
5. **Cron:** `/api/jobs/run` must run every minute (reminders are sent in the 10 minutes
   before the 15-minute mark). Confirm the scheduler is green.
6. **Keys and balances:** MSG91 credits, Resend quota, AiSensy credits, Razorpay account in
   good standing. A run-out stops OTPs or messages, not payments.
7. **Notice:** publish the day's notice (`/admin/notice`) only once the facts are confirmed.

## On the day

| Watch | Where | Normal |
|---|---|---|
| Errors and latency | host dashboard / logs | 5xx < 1 %, p95 < 1 s |
| Jobs backlog | `/api/jobs/run` JSON (`jobs`, `reminders`) | backlog clears each minute |
| Payments vs bookings | `/admin/hisaab`, `/admin/bookings` | every captured payment has its rows |
| Crowd | `/admin/crowd` | update every 1–2 hours |

### If something goes wrong

Every switch fails closed and needs no deploy: change the env value and restart.

| Symptom | Action |
|---|---|
| Site slow, content pages fine on the CDN | Do nothing to content; switch the heaviest money module off first (`FEATURE_PRASAD_SHOP` → `FEATURE_SEVA_BOOKING` → `FEATURE_DONATIONS`). |
| OTP SMS failing | MSG91 status/credits; tell devotees by a notice that online booking is paused; switch the module off if it lasts. |
| Payments captured but no booking/receipt | Don't refund by hand. The webhook is the source of truth: check Razorpay webhook delivery, then the jobs output. Unfulfilled lines refund themselves. |
| Reminder backlog (> 300 due per minute) | Raise the cron frequency or accept that late reminders are dropped (they are never sent after the aarti starts). |
| Stream down | Clear the ID in `/admin/live` (the page then shows "No stream right now" and the times) and post a notice. |
| Attack / abuse | Block at the CDN/WAF; if data may have leaked, follow `docs/runbooks/breach.md`. |

## After the day

- Check the jobs that failed (`last_error`), refunds issued, and any oversell (there should be
  none: the DB CHECK forbids it).
- Write a short CHANGELOG entry with the traffic, the incidents and what to change.
