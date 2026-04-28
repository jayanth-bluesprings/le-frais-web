-- =============================================================
-- Phase 2: Customer Addresses
-- =============================================================

CREATE TABLE IF NOT EXISTS customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  label VARCHAR(50) DEFAULT 'Other',
  street VARCHAR(255),
  address_line_1 VARCHAR(255),
  address_line_2 VARCHAR(255),
  city VARCHAR(100) NOT NULL DEFAULT '',
  state VARCHAR(100),
  postal_code VARCHAR(20),
  zip_code VARCHAR(20),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  address_type VARCHAR(50) DEFAULT 'other',
  instructions TEXT,
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON customer_addresses(customer_id);

-- Add customer reference column to orders if not exists
ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_ref_id UUID;
