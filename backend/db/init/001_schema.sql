CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY,
  order_type TEXT NOT NULL,
  table_number INT,
  customer_name TEXT,
  phone TEXT,
  delivery_address TEXT,
  status TEXT NOT NULL,
  total_amount INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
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
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
