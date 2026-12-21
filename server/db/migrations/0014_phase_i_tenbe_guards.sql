-- Phase I batch 3 guards that the schema DSL can't express.
-- 1. A Form 10BD filing record is a statutory fact: append-only (a revision is a new row).
CREATE TRIGGER tenbd_filings_no_update_delete
  BEFORE UPDATE OR DELETE ON tenbd_filings
  FOR EACH ROW EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER tenbd_filings_no_truncate
  BEFORE TRUNCATE ON tenbd_filings
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
-- 2. A 10BE certificate is never changed in place (a corrected one is a new upload). Rows may be
--    deleted only by the devotee's erasure, so DELETE stays allowed; UPDATE and TRUNCATE do not.
CREATE TRIGGER tenbe_certificates_no_update
  BEFORE UPDATE ON tenbe_certificates
  FOR EACH ROW EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER tenbe_certificates_no_truncate
  BEFORE TRUNCATE ON tenbe_certificates
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
