-- =============================================================
-- Phase 6: Delivery Management Tables
-- =============================================================

CREATE TABLE IF NOT EXISTS delivery_drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  vehicle_type VARCHAR(50) DEFAULT 'bike',
  vehicle_number VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  current_orders INTEGER DEFAULT 0,
  completed_orders INTEGER DEFAULT 0,
  rating DECIMAL(3, 2) DEFAULT 5.0,
  last_location_update TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id),
  driver_id UUID REFERENCES delivery_drivers(id),
  status VARCHAR(50) DEFAULT 'assigned',
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  distance_km DECIMAL(10, 2),
  estimated_delivery_time INTEGER,
  actual_delivery_time INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_delivery_assignments_order ON delivery_assignments(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_assignments_driver ON delivery_assignments(driver_id);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS driver_id UUID REFERENCES delivery_drivers(id);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivery_address_id UUID;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS estimated_delivery_time_mins INTEGER;
