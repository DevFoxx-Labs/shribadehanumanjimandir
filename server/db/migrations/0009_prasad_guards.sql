-- Phase G guards that the schema DSL can't express.
-- 1. An order's history and the sale documents are append-only, like payments and receipts.
CREATE TRIGGER prasad_order_events_no_update_delete
  BEFORE UPDATE OR DELETE ON prasad_order_events
  FOR EACH ROW EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER prasad_order_events_no_truncate
  BEFORE TRUNCATE ON prasad_order_events
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER prasad_invoices_no_update_delete
  BEFORE UPDATE OR DELETE ON prasad_invoices
  FOR EACH ROW EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
CREATE TRIGGER prasad_invoices_no_truncate
  BEFORE TRUNCATE ON prasad_invoices
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
-- 2. The invoice counter only ever moves up by exactly one and is never deleted (gap-free serials).
CREATE OR REPLACE FUNCTION invoice_series_check() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'invoice_series rows are never deleted' USING ERRCODE = 'check_violation';
  END IF;
  IF NEW.fy <> OLD.fy OR NEW.last <> OLD.last + 1 THEN
    RAISE EXCEPTION 'invoice serial must move up by one' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER invoice_series_guard
  BEFORE UPDATE OR DELETE ON invoice_series
  FOR EACH ROW EXECUTE FUNCTION invoice_series_check();
--> statement-breakpoint
CREATE TRIGGER invoice_series_no_truncate
  BEFORE TRUNCATE ON invoice_series
  FOR EACH STATEMENT EXECUTE FUNCTION append_only_reject_change();
--> statement-breakpoint
-- 3. An order's state only moves along the allowed edges (server/prasad/orders.ts is the only
--    writer; this is the last line of defence against a bad UPDATE).
CREATE OR REPLACE FUNCTION prasad_orders_check_transition() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.status = OLD.status THEN RETURN NEW; END IF;
  IF (OLD.mode, OLD.status, NEW.status) IN (
    ('delivery', 'placed', 'packed'), ('delivery', 'placed', 'dispatched'), ('delivery', 'packed', 'dispatched'),
    ('delivery', 'dispatched', 'delivered'),
    ('pickup', 'placed', 'packed'), ('pickup', 'placed', 'ready'), ('pickup', 'packed', 'ready'), ('pickup', 'ready', 'collected'),
    ('delivery', 'placed', 'cancelled'), ('delivery', 'packed', 'cancelled'),
    ('pickup', 'placed', 'cancelled'), ('pickup', 'packed', 'cancelled'), ('pickup', 'ready', 'cancelled'),
    ('delivery', 'cancelled', 'refunded'), ('pickup', 'cancelled', 'refunded')
  ) THEN RETURN NEW; END IF;
  RAISE EXCEPTION 'prasad order % % -> % not allowed', OLD.mode, OLD.status, NEW.status USING ERRCODE = 'check_violation';
END;
$$;
--> statement-breakpoint
CREATE TRIGGER prasad_orders_transition
  BEFORE UPDATE OF status ON prasad_orders
  FOR EACH ROW EXECUTE FUNCTION prasad_orders_check_transition();
--> statement-breakpoint
-- 4. Mode, product, amount and buyer of a paid order never change after payment.
CREATE OR REPLACE FUNCTION prasad_orders_frozen() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.mode <> OLD.mode OR NEW.product_id <> OLD.product_id OR NEW.qty <> OLD.qty OR NEW.amount_paise <> OLD.amount_paise
     OR NEW.devotee_id <> OLD.devotee_id OR NEW.checkout_id <> OLD.checkout_id OR NEW.line_id <> OLD.line_id OR NEW.code <> OLD.code THEN
    RAISE EXCEPTION 'paid prasad order facts are fixed' USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER prasad_orders_frozen
  BEFORE UPDATE ON prasad_orders
  FOR EACH ROW EXECUTE FUNCTION prasad_orders_frozen();
--> statement-breakpoint
CREATE TRIGGER prasad_orders_no_delete
  BEFORE DELETE ON prasad_orders
  FOR EACH ROW EXECUTE FUNCTION append_only_reject_change();
