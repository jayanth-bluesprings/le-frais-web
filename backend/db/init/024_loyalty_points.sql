CREATE TABLE IF NOT EXISTS loyalty_points (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id  UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  order_id     UUID REFERENCES orders(id) ON DELETE SET NULL,
  points       INTEGER NOT NULL, -- positive = earned, negative = redeemed
  type         VARCHAR(20) NOT NULL DEFAULT 'earned', -- 'earned' | 'redeemed' | 'adjusted'
  description  TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_loyalty_customer ON loyalty_points(customer_id);
-- 1 point per ₹10 spent → hardcoded as POINTS_PER_10_RUPEES = 1
-- 1 point = ₹1 redemption value
