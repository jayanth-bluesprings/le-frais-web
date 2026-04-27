CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY,
  customer_id UUID,
  order_type TEXT NOT NULL,
  table_number INT,
  customer_name TEXT,
  phone TEXT,
  delivery_address TEXT,
  status TEXT NOT NULL DEFAULT 'PLACED',
  payment_status TEXT DEFAULT 'PENDING',
  payment_method TEXT DEFAULT 'CARD',
  subtotal INT DEFAULT 0,
  gst INT DEFAULT 0,
  service_charge INT DEFAULT 0,
  delivery_charge INT DEFAULT 0,
  discount INT DEFAULT 0,
  total_amount INT NOT NULL,
  estimated_time INT DEFAULT 15,
  special_instructions TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  name TEXT NOT NULL,
  price INT NOT NULL,
  quantity INT NOT NULL,
  is_veg BOOLEAN
);

CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
