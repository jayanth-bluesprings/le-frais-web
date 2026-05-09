-- =============================================================
-- Phase 16: Upgrade discounts table to backoffice schema
-- Safe to re-run (ADD COLUMN IF NOT EXISTS).
-- The original table used `discount_percentage`; we add the new
-- columns and copy the data so both old and new code works.
-- =============================================================

-- Add new columns (no-op if they already exist)
ALTER TABLE discounts
  ADD COLUMN IF NOT EXISTS discount_type  VARCHAR(20)   NOT NULL DEFAULT 'percentage',
  ADD COLUMN IF NOT EXISTS discount_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS usage_count    INTEGER       NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS max_usage      INTEGER,
  ADD COLUMN IF NOT EXISTS valid_from     TIMESTAMPTZ   DEFAULT NOW(),
  ADD COLUMN IF NOT EXISTS updated_at     TIMESTAMPTZ   NOT NULL DEFAULT NOW();

-- Back-fill discount_value from discount_percentage where discount_value is still 0
UPDATE discounts
SET discount_value = discount_percentage
WHERE discount_percentage IS NOT NULL
  AND discount_value = 0;
