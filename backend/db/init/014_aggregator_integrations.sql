-- =============================================================
-- Phase 14: Aggregator platform integrations
-- Tracks Swiggy / Zomato / other delivery platform configs and
-- adds a `source` column to orders for per-platform analytics.
-- Safe to re-run (IF NOT EXISTS / ON CONFLICT DO NOTHING).
-- =============================================================

-- Track which platform each order came from
ALTER TABLE orders ADD COLUMN IF NOT EXISTS source VARCHAR(50) DEFAULT 'direct';

CREATE INDEX IF NOT EXISTS idx_orders_source ON orders(source);

-- Platform integration configuration (one row per platform)
CREATE TABLE IF NOT EXISTS aggregator_integrations (
  id               UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  platform         VARCHAR(50) NOT NULL UNIQUE,
  display_name     VARCHAR(100),
  is_enabled       BOOLEAN     NOT NULL DEFAULT false,
  api_key          VARCHAR(255),
  webhook_secret   VARCHAR(255),
  restaurant_id    VARCHAR(255),
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Seed default rows for the platforms we support
INSERT INTO aggregator_integrations (platform, display_name, is_enabled) VALUES
  ('swiggy',   'Swiggy',     false),
  ('zomato',   'Zomato',     false),
  ('ubereats', 'Uber Eats',  false),
  ('magicpin', 'MagicPin',   false)
ON CONFLICT (platform) DO NOTHING;

-- Log every menu-sync or order-sync attempt
CREATE TABLE IF NOT EXISTS aggregator_sync_log (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  platform     VARCHAR(50) NOT NULL,
  sync_type    VARCHAR(50) NOT NULL DEFAULT 'menu',
  status       VARCHAR(20) NOT NULL DEFAULT 'success',
  items_synced INTEGER     DEFAULT 0,
  message      TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_aggregator_sync_log_platform
  ON aggregator_sync_log(platform, created_at DESC);
