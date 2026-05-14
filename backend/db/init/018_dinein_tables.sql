CREATE TABLE IF NOT EXISTS restaurant_tables (
  id BIGSERIAL PRIMARY KEY,
  table_name VARCHAR(120) NOT NULL,
  qr_token VARCHAR(128) NOT NULL UNIQUE,
  qr_url TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_restaurant_tables_qr_token
  ON restaurant_tables(qr_token);

CREATE INDEX IF NOT EXISTS idx_restaurant_tables_is_active
  ON restaurant_tables(is_active);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS table_id BIGINT REFERENCES restaurant_tables(id);

CREATE INDEX IF NOT EXISTS idx_orders_table_id ON orders(table_id);
