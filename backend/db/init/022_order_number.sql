-- =============================================================
-- Phase 22: Consistent order_number across all surfaces
-- Adds a DB-generated sequential order number so every surface
-- (mobile, frontoffice, backoffice) can show the same short ID.
-- =============================================================

CREATE SEQUENCE IF NOT EXISTS order_number_seq START WITH 1001;

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS order_number BIGINT DEFAULT nextval('order_number_seq');

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
