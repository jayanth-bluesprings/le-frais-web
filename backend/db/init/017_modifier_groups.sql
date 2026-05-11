-- =============================================================
-- Phase 17: Modifier Groups for menu item customization
-- Supports add-ons, variants, and options (single / multi select)
-- Safe to re-run (IF NOT EXISTS guards throughout)
-- =============================================================

CREATE TABLE IF NOT EXISTS modifier_groups (
  id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name           VARCHAR(255) NOT NULL,
  selection_type VARCHAR(20)  DEFAULT 'multi'
                   CHECK (selection_type IN ('single', 'multi')),
  is_required    BOOLEAN      DEFAULT false,
  min_selections INTEGER      DEFAULT 0,
  max_selections INTEGER,
  display_order  INTEGER      DEFAULT 0,
  created_at     TIMESTAMPTZ  DEFAULT NOW(),
  updated_at     TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS modifier_options (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id      UUID         NOT NULL REFERENCES modifier_groups(id) ON DELETE CASCADE,
  name          VARCHAR(255) NOT NULL,
  price_cents   INTEGER      DEFAULT 0,
  is_default    BOOLEAN      DEFAULT false,
  is_available  BOOLEAN      DEFAULT true,
  display_order INTEGER      DEFAULT 0,
  created_at    TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS item_modifier_groups (
  item_id       UUID NOT NULL REFERENCES menu_items(id)      ON DELETE CASCADE,
  group_id      UUID NOT NULL REFERENCES modifier_groups(id) ON DELETE CASCADE,
  display_order INTEGER DEFAULT 0,
  PRIMARY KEY (item_id, group_id)
);

CREATE INDEX IF NOT EXISTS idx_modifier_options_group
  ON modifier_options(group_id);

CREATE INDEX IF NOT EXISTS idx_item_modifier_groups_item
  ON item_modifier_groups(item_id);

CREATE INDEX IF NOT EXISTS idx_item_modifier_groups_group
  ON item_modifier_groups(group_id);
