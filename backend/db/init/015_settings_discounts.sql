-- =============================================================
-- Phase 15: Restaurant settings + discounts table
-- Safe to re-run (IF NOT EXISTS / ON CONFLICT DO NOTHING).
-- =============================================================

-- Key-value store for restaurant configuration
CREATE TABLE IF NOT EXISTS restaurant_settings (
  key        VARCHAR(100) PRIMARY KEY,
  value      TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO restaurant_settings (key, value) VALUES
  ('restaurant_name',    'Le Frais'),
  ('address',            ''),
  ('phone',              ''),
  ('email',              ''),
  ('gstin',              ''),
  ('gst_percentage',     '5'),
  ('service_charge_pct', '10'),
  ('currency',           'INR'),
  ('timezone',           'Asia/Kolkata'),
  ('opening_time',       '09:00'),
  ('closing_time',       '23:00')
ON CONFLICT (key) DO NOTHING;

-- Discounts / promo codes
CREATE TABLE IF NOT EXISTS discounts (
  id               UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  code             VARCHAR(50)  NOT NULL UNIQUE,
  description      TEXT,
  discount_type    VARCHAR(20)  NOT NULL DEFAULT 'percentage', -- 'percentage' | 'flat'
  discount_value   NUMERIC(10,2) NOT NULL,
  max_discount     NUMERIC(10,2),
  min_order_value  NUMERIC(10,2) DEFAULT 0,
  valid_from       TIMESTAMPTZ  DEFAULT NOW(),
  valid_till       TIMESTAMPTZ,
  max_usage        INTEGER,
  usage_count      INTEGER      NOT NULL DEFAULT 0,
  is_active        BOOLEAN      NOT NULL DEFAULT true,
  created_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ  NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discounts_code     ON discounts(code);
CREATE INDEX IF NOT EXISTS idx_discounts_active   ON discounts(is_active, valid_till);

-- Reviews / feedback (safe to re-run if schema already created in 007)
CREATE TABLE IF NOT EXISTS reviews (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id     UUID        REFERENCES orders(id) ON DELETE SET NULL,
  customer_id  UUID        REFERENCES customers(id) ON DELETE SET NULL,
  menu_item_id UUID,
  rating       SMALLINT    NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title        VARCHAR(200),
  comment      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_order    ON reviews(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_customer ON reviews(customer_id);
CREATE INDEX IF NOT EXISTS idx_reviews_item     ON reviews(menu_item_id);
