# Runbook: database, migrations, backups and the restore drill

For whoever runs the portal's database. Plan C1, C7.

The portal reads from Postgres only for staff-published data. That covers notices, crowd, shringar photos, timing overrides, festival dates, staff accounts and the audit log.

**Public pages never depend on it.** If the database is down, every page still renders from the repo's timings and content, and admin changes simply don't show. So an outage hides today's notice, but it never takes the site down.

## 1. Environments

| Env | `DATABASE_URL` | Who | Notes |
|---|---|---|---|
| Local dev / tests | `pglite:./.data/dev` or `pglite:memory` | developer | Real Postgres compiled to WASM, a file in `.data/` (git-ignored). Refused in production unless `DB_LOCAL_VERIFY=true` (local verify builds only). |
| Production | `postgres://…?sslmode=require` | owner | Managed Postgres, **India region** (e.g. AWS ap-south-1 / Azure Central India). |

Every script prints the target first (`Target: local PGlite …` or `Target: REMOTE (treat as production) db.example.com`). Unknown or remote host = production.

## 2. Migrations (forward-only)

- Schema lives in `server/db/schema.ts`. Generate a new migration with `npm run db:generate`. This only writes SQL into `server/db/migrations/`; review it before committing.
- Migrations are **additive**: nullable or defaulted columns, new tables. Use expand → backfill → contract over separate releases. Never edit a migration that has run anywhere. There is no `down`: fix forward with a new migration.
- `0001_audit_append_only.sql` is hand-written. It adds triggers that refuse `UPDATE`, `DELETE` and `TRUNCATE` on `audit_log`. Never drop it.
- To apply:
  ```
  DATABASE_URL=… npm run db:migrate                       # local
  DATABASE_URL=… npm run db:migrate -- --confirm=<host>   # remote: must name the host
  ```
  The script refuses a remote database without `--confirm=<that host>`. It is idempotent: a second run applies nothing.
- Production order:
  1. Fresh backup (§3).
  2. Run on a staging copy.
  3. `db:migrate --confirm=<host>`.
  4. Deploy the app.
  5. Check `/admin` and the public pages.
  6. Add a change log entry.
- **Never** run `drizzle-kit push`, `drop`, `TRUNCATE`, or a hand-written `DELETE`/`UPDATE` without `WHERE` against production. There is no destructive script in this repo on purpose.

## 3. Backups

Set these up on the provider console (owner task, `docs/owner-todo.md`):

- **Point-in-time recovery (PITR)** on, at least 7 days (14 recommended).
- **Daily snapshot**, kept 30 days.
- **A copy outside the provider**: a weekly `pg_dump`, encrypted, to a separate account or bucket with object lock (versioned, write-once). This protects against a compromised provider account.
  ```
  pg_dump --format=custom --no-owner "$DATABASE_URL" | age -r <owner public key> > rd-$(date +%F).dump.age
  ```
- Backups hold staff emails and Argon2id hashes. TOTP secrets are AES-GCM sealed with `AUTH_ENCRYPTION_KEY`, which is **not** in the database. Keep that key in the password manager. Without it, staff can still reset their password, but they must set up 2FA again (§5).

## 4. Restore drill (do it before launch, then every 6 months)

The goal is to prove a backup restores, in under an hour, to a working site.

1. Create a **new** empty database from the latest PITR point or snapshot. Never restore over production.
2. Point a staging deploy at it (`DATABASE_URL`, the same `AUTH_ENCRYPTION_KEY`, `FEATURE_ADMIN=true`).
3. `npm run db:migrate -- --confirm=<staging host>` should apply nothing, because the schema is already current.
4. Check:
   - Sign in to `/admin` with a real staff account and 2FA. This proves the encryption key matches.
   - The audit page lists the latest changes from before the backup time.
   - The public `/darshan` page shows the restored notice, crowd and overrides.
   - `SELECT count(*) FROM audit_log;` is close to production's count at the backup time.
5. Record the date, backup point, time taken, row counts and problems in `changes/CHANGELOG.md` ("Ops › Restore drill").
6. Delete the staging copy.

For a real incident, do the same, then switch production `DATABASE_URL` to the restored database and redeploy. Tell staff that changes after the restore point must be made again.

## 5. Staff accounts and keys

- First admin: `npm run staff:create -- admin@temple.example "Full Name" admin`, run where `DATABASE_URL` points at production. It reads the temporary password from stdin, so it doesn't end up in shell history. The person sets up 2FA at first sign-in.
- Later accounts: `/admin/staff` (admin role only).
- A lost phone or 2FA:
  1. An admin disables the account at `/admin/staff`, which ends its sessions.
  2. Create a new one for the person.
  3. A built-in 2FA reset is a known gap.
- **Rotating `AUTH_ENCRYPTION_KEY`** makes every stored TOTP secret unreadable, so every staff member must set up 2FA again. Do it only if the key leaks. Then:
  1. Set the new key and redeploy.
  2. Disable the accounts and recreate them.
  3. Record it in the change log.
- A database password leak: rotate it on the provider, update `DATABASE_URL`, redeploy.

## 6. Money tables and jobs (Phase D)

- `payments` and `consent_records` are append-only (migration 0003 triggers): corrections are new rows, such as a refund row. They are never edited.
- `/api/jobs/run` (cron, every minute, `Authorization: Bearer $CRON_SECRET`):
  - releases expired capacity holds;
  - runs due jobs (refunds) with backoff;
  - applies the retention schedule.
  A job that keeps failing keeps its `last_error`. Check `select kind, attempts, last_error from jobs where done_at is null and attempts >= max_attempts` until the admin screen exists (known-gaps #28).
- A refund stuck in `pending` with no `gateway_refund_id`: check the jobs table, then the Razorpay dashboard. Never insert a refund by hand.

## 7. Retention

- `audit_log`: kept for the life of the portal (proof of who changed what). It is append-only by trigger.
- `staff_sessions`: deleted on sign-out, expiry or idle. Expired rows are removed when read. A periodic purge job is a known gap.
- `auth_throttle`: one row per key; windows reset in place.
- `otp_challenges`: 30 days. `devotee_sessions`: removed after expiry. Unpaid `checkouts` (email, address): 24 h after expiry. `webhook_events`: 90 days. Paid checkouts, `payments` and `refunds`: statutory period (CA to confirm).
- Notices, crowd and overrides: kept as history and hidden when expired or withdrawn.
