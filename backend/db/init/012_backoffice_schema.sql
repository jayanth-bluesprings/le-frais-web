-- =============================================================
-- Phase 12: Backoffice schema extensions
-- Safe to re-run (IF NOT EXISTS / IF column does not exist).
-- =============================================================

-- Category hierarchy (parent → child)
ALTER TABLE menu_categories
  ADD COLUMN IF NOT EXISTS parent_category_id UUID REFERENCES menu_categories(id),
  ADD COLUMN IF NOT EXISTS icon VARCHAR(100);

-- Item backoffice fields
ALTER TABLE menu_items
  ADD COLUMN IF NOT EXISTS is_featured  BOOLEAN DEFAULT false,
  ADD COLUMN IF NOT EXISTS cost_cents   INTEGER DEFAULT 0;

-- Short code: unique per item (nullable)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name='menu_items' AND column_name='short_code'
  ) THEN
    ALTER TABLE menu_items ADD COLUMN short_code VARCHAR(20);
    CREATE UNIQUE INDEX idx_menu_items_short_code
      ON menu_items(short_code) WHERE short_code IS NOT NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_menu_categories_parent
  ON menu_categories(parent_category_id);
