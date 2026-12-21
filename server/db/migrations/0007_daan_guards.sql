-- Phase F guards that the schema DSL can't express.
-- 1. Receipts and their reversing entries are financial records: append-only, like payments.
CREATE TRIGGER donations_no_update_delete
  BEFORE UPDATE OR DELETE ON donations
  FOR EACH ROW EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER donations_no_truncate
  BEFORE TRUNCATE ON donations
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER receipt_cancellations_no_update_delete
  BEFORE UPDATE OR DELETE ON receipt_cancellations
  FOR EACH ROW EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER receipt_cancellations_no_truncate
  BEFORE TRUNCATE ON receipt_cancellations
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
-- 2. A financial year's receipt counter only ever moves up by exactly one and is never deleted,
--    so a serial can't be skipped or handed out twice by a bad UPDATE.
CREATE OR REPLACE FUNCTION receipt_series_check() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'receipt_series rows are never deleted' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.fy <> OLD.fy OR NEW.last <> OLD.last + 1 THEN
    RAISE EXCEPTION 'receipt serial must move up by one' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER receipt_series_guard
  BEFORE UPDATE OR DELETE ON receipt_series
  FOR EACH ROW EXECUTE FUNCTION receipt_series_check();
--> statement-breakpoint
CREATE TRIGGER receipt_series_no_truncate
  BEFORE TRUNCATE ON receipt_series
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
