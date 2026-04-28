-- =============================================================
-- Phase 3: Payment Tables
-- =============================================================

ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_gateway VARCHAR(50);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_gateway_id VARCHAR(255);

CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id),
  customer_id UUID,
  amount_cents INTEGER NOT NULL,
  currency VARCHAR(3) DEFAULT 'INR',
  payment_gateway VARCHAR(50) DEFAULT 'mock',
  payment_gateway_id VARCHAR(255),
  payment_method VARCHAR(50),
  status VARCHAR(50) DEFAULT 'pending',
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id);

CREATE TABLE IF NOT EXISTS discounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  discount_percentage DECIMAL(5, 2),
  max_discount INTEGER,
  min_order_value INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  valid_till TIMESTAMPTZ,
  usage_limit INTEGER,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

INSERT INTO discounts (code, description, discount_percentage, max_discount, min_order_value, is_active, valid_till) VALUES
  ('WELCOME10', 'Welcome offer - 10% off your first order', 10.00, 10000, 20000, true, NOW() + INTERVAL '1 year'),
  ('SAVE20', 'Save 20% on orders above ₹300', 20.00, 20000, 30000, true, NOW() + INTERVAL '6 months'),
  ('FLAT50', 'Flat ₹50 off on orders above ₹200', 0.00, 5000, 20000, true, NOW() + INTERVAL '3 months')
ON CONFLICT (code) DO NOTHING;
