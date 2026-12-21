-- Phase E guards that the schema DSL can't express.
-- 1. A booking's history is append-only, like audit_log, consent_records and payments.
CREATE TRIGGER booking_events_no_update_delete
  BEFORE UPDATE OR DELETE ON booking_events
  FOR EACH ROW EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER booking_events_no_truncate
  BEFORE TRUNCATE ON booking_events
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
-- 2. A premium proof belongs to one booking (circular with bookings.proof_id, so added here).
ALTER TABLE proofs ADD CONSTRAINT proofs_booking_fk FOREIGN KEY (booking_id) REFERENCES bookings(id) ON DELETE RESTRICT;
--> statement-breakpoint
-- 3. A booking's state only moves along the allowed edges (server/seva/bookings.ts is the only
--    writer; this is the last line of defence against a bad UPDATE).
CREATE OR REPLACE FUNCTION bookings_check_transition() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  IF (OLD.status, NEW.status) IN (
    ('confirmed', 'scheduled'), ('confirmed', 'performed'), ('scheduled', 'performed'),
    ('performed', 'proof_sent'), ('proof_sent', 'closed'),
    ('confirmed', 'cancelled'), ('scheduled', 'cancelled'), ('cancelled', 'refunded'),
    ('scheduled', 'confirmed')
  ) THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'booking status % -> % not allowed', OLD.status, NEW.status USING ERRCODE = 'check_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER bookings_transition
  BEFORE UPDATE OF status ON bookings
  FOR EACH ROW EXECUTE FUNCTION bookings_check_transition();
