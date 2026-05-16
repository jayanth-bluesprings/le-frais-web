-- Add customer targeting to discounts: NULL = global, array = specific users only
ALTER TABLE discounts
  ADD COLUMN IF NOT EXISTS customer_ids UUID[] DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS target_label TEXT DEFAULT NULL; -- e.g. "VIP Customers", "Birthday offer"

CREATE INDEX IF NOT EXISTS idx_discounts_customer_ids ON discounts USING GIN (customer_ids);
