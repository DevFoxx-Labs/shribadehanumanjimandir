# Runbook: rotating `AUTH_ENCRYPTION_KEY`

For the portal's technical lead. Rotate when the key may have leaked (a `.env` copied to the wrong
place, a laptop lost, a former team member had it), and as routine every 12 months.

## What the key does

| Use | Where | What a rotation does to it |
|---|---|---|
| Seals staff TOTP secrets | `staff_users.totp_secret_enc` | Opened with the old key until that staff member signs in once; then re-sealed with the new key automatically. |
| Seals full PANs (80G donations) | `donations.pan_sealed` (append-only, never re-sealed) | Opened with the old key **for as long as it stays in `AUTH_ENCRYPTION_KEY_PREVIOUS`**. Needed only for the Form 10BD export. |
| Signs links (receipt, bill, proof, pickup QR, 10BE notice) | `server/daan`, `server/prasad`, `server/seva` | Links made with the old key stop working. Devotees can download receipts and bills again from My khata. |
| OTP code hashes, Ram naam challenges | `server/devotee/otp.ts`, `server/ramnaam` | Codes and pages in progress fail once; the devotee asks for a new one. |

Only the current key seals or signs anything. Previous keys are used only by `open()`
(`server/auth/crypto.ts`).

## Steps

Environment first: say which deployment you are changing (staging or production) and check the
host before you touch anything.

1. Generate a new key:
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`.
   Store it in the password manager next to the old one, with today's date.
2. In the host's environment settings (never in git):
   - `AUTH_ENCRYPTION_KEY` = the new key;
   - `AUTH_ENCRYPTION_KEY_PREVIOUS` = the old key (if there is already a previous key, keep it
     too, comma-separated).
   A malformed previous key makes admin, checkout and Ram naam a 404 (fail closed). Check the
   deployment after the change.
3. Redeploy. Sign in to `/admin` yourself: it must work with your existing authenticator.
4. Ask every staff member to sign in once. Each sign-in re-seals that person's TOTP secret with
   the new key. Check who has signed in since the rotation in the audit log (`auth.signed_in`
   rows after the rotation time).
5. Run a Form 10BD export for the current year in `/admin/hisaab`: the PAN column must be filled.

## When the old key may be removed

- **Never while 80G PANs sealed with it are still needed.** A PAN sealed under an old key can only
  be opened with that key, so it must stay in `AUTH_ENCRYPTION_KEY_PREVIOUS` for as long as the
  trust must keep donation records (the period is for the trust's CA to confirm; see
  docs/owner-todo.md), or those PANs are lost for good.
- If the old key leaked, keeping it as a previous key does not add risk: whoever has it can
  already open the rows it sealed. What the rotation protects is everything sealed from now on.
- A staff member who has not signed in since the rotation would fail 2FA once the old key is
  removed (there is no 2FA reset yet; see known-gaps). Remove the old key only after step 4 is
  complete for everyone.

## If the key is lost (not leaked)

Sealed TOTP secrets and PANs under it cannot be recovered. Staff must be re-created (new
2FA set-up), and PANs for open 80G years must be asked from the donors again before the 10BD.
Keep the key in two places (password manager + the owner's offline copy).
