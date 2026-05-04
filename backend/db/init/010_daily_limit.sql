-- =============================================================
-- Phase 10: Daily Quantity Limit for Menu Items
-- =============================================================

ALTER TABLE menu_items
  ADD COLUMN IF NOT EXISTS daily_limit     INTEGER     DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS sold_today      INTEGER     NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS sold_today_date DATE        DEFAULT CURRENT_DATE;

-- Index to speed up the nightly reset and limit-check queries
CREATE INDEX IF NOT EXISTS idx_menu_items_sold_today_date ON menu_items(sold_today_date);

-- Helper: reset sold_today for all items whose sold_today_date < today
-- Run this at midnight (or lazily on the first request of each day).
-- Called by POST /api/admin/menu/items/reset-daily
CREATE OR REPLACE FUNCTION reset_menu_daily_counts() RETURNS void LANGUAGE sql AS $$
  UPDATE menu_items
  SET sold_today      = 0,
      sold_today_date = CURRENT_DATE,
      is_available    = CASE WHEN daily_limit IS NOT NULL THEN true ELSE is_available END,
      updated_at      = NOW()
  WHERE sold_today_date < CURRENT_DATE;
$$;
