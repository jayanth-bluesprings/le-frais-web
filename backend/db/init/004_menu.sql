-- =============================================================
-- Phase 4: Menu Database Tables
-- =============================================================

CREATE TABLE IF NOT EXISTS menu_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  image_url VARCHAR(500),
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES menu_categories(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL DEFAULT 0,
  image_url VARCHAR(500),
  is_vegetarian BOOLEAN DEFAULT false,
  is_spicy BOOLEAN DEFAULT false,
  spice_level INTEGER,
  calories INTEGER,
  tags JSONB DEFAULT '[]',
  dietary JSONB DEFAULT '[]',
  rating DECIMAL(3, 2) DEFAULT 0,
  rating_count INTEGER DEFAULT 0,
  preparation_time INTEGER DEFAULT 15,
  is_available BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_menu_items_category ON menu_items(category_id);
CREATE INDEX IF NOT EXISTS idx_menu_items_available ON menu_items(is_available);

CREATE TABLE IF NOT EXISTS menu_item_customizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  options JSONB DEFAULT '[]',
  is_required BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed categories
INSERT INTO menu_categories (id, name, display_order) VALUES
  (gen_random_uuid(), 'Appetizers', 1),
  (gen_random_uuid(), 'Chinese Starters', 2),
  (gen_random_uuid(), 'Momos', 3),
  (gen_random_uuid(), 'Main Course', 4),
  (gen_random_uuid(), 'Beverages', 5),
  (gen_random_uuid(), 'Desserts', 6)
ON CONFLICT (name) DO NOTHING;

-- Seed menu items from hardcoded data
INSERT INTO menu_items (id, category_id, name, description, price_cents, image_url, is_vegetarian, is_available, tags, dietary, preparation_time)
SELECT gen_random_uuid(), mc.id, item.name, item.description, item.price_cents,
       item.image_url, item.is_veg, true, item.tags, item.dietary, item.prep_time
FROM menu_categories mc
JOIN (VALUES
  ('Appetizers', 'French Fries Plain', 'Crispy golden fries lightly salted', 8900, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 10),
  ('Appetizers', 'French Fries Peri Peri', 'Spicy peri peri seasoned crispy fries', 10900, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400', true, '["SPICY"]'::jsonb, '["vegetarian"]'::jsonb, 10),
  ('Appetizers', 'Onion Rings', 'Crispy battered onion rings with dipping sauce', 9900, 'https://images.unsplash.com/photo-1639024471283-03518883512d?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 10),
  ('Appetizers', 'Chicken Pop Corn', 'Bite-sized crispy chicken pieces with tangy sauce', 14900, 'https://images.unsplash.com/photo-1562967914-608f82629710?w=400', false, '["BESTSELLER"]'::jsonb, '[]'::jsonb, 15),
  ('Appetizers', 'Potato Bytes', 'Seasoned potato bites with herb mayo', 7900, 'https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 10),
  ('Appetizers', 'Chicken Nuggets', '6 pieces of tender chicken nuggets with sauce', 13900, 'https://images.unsplash.com/photo-1562967914-608f82629710?w=400', false, '[]'::jsonb, '[]'::jsonb, 12),
  ('Chinese Starters', 'Dragon Chicken', 'Crispy chicken tossed in spicy dragon sauce', 17900, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400', false, '["SPICY","BESTSELLER"]'::jsonb, '[]'::jsonb, 20),
  ('Chinese Starters', 'Chicken 65', 'Classic South Indian style spicy chicken starter', 16900, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400', false, '["SPICY"]'::jsonb, '[]'::jsonb, 20),
  ('Chinese Starters', 'Lemon Chicken', 'Tender chicken pieces in tangy lemon sauce', 15900, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400', false, '[]'::jsonb, '[]'::jsonb, 20),
  ('Chinese Starters', 'Butter Garlic Prawns', 'Juicy prawns sautéed in butter garlic sauce', 24900, 'https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=400', false, '["PREMIUM"]'::jsonb, '[]'::jsonb, 25),
  ('Chinese Starters', 'Veg Manchurian', 'Crispy vegetable balls in spicy manchurian gravy', 13900, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 15),
  ('Chinese Starters', 'Chilli Paneer', 'Crispy paneer tossed in spicy Indo-Chinese sauce', 15900, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400', true, '["SPICY"]'::jsonb, '["vegetarian"]'::jsonb, 15),
  ('Momos', 'Chicken Steamed Momos', '8 pieces of juicy chicken dumplings with sauce', 13900, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=400', false, '["BESTSELLER"]'::jsonb, '[]'::jsonb, 20),
  ('Momos', 'Veg Steamed Momos', '8 pieces of fresh vegetable dumplings', 11900, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 20),
  ('Momos', 'Paneer Steamed Momos', '8 pieces of spiced paneer dumplings', 12900, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 20),
  ('Momos', 'Prawn Steamed Momos', '8 pieces of fresh prawn dumplings', 15900, 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?w=400', false, '["PREMIUM"]'::jsonb, '[]'::jsonb, 22),
  ('Main Course', 'Chicken Biryani', 'Fragrant basmati rice with tender chicken pieces', 22900, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400', false, '["BESTSELLER","CHEF''S PICK"]'::jsonb, '[]'::jsonb, 30),
  ('Main Course', 'Paneer Butter Masala', 'Creamy tomato-based curry with fresh paneer', 18900, 'https://images.unsplash.com/photo-1585937421612-70a008356fbe?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 25),
  ('Main Course', 'Mutton Keema', 'Spiced minced mutton slow-cooked with herbs', 24900, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?w=400', false, '["SPICY","PREMIUM"]'::jsonb, '[]'::jsonb, 35),
  ('Main Course', 'Chana Masala', 'Hearty chickpea curry in aromatic spices', 15900, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?w=400', true, '[]'::jsonb, '["vegetarian","vegan"]'::jsonb, 20),
  ('Beverages', 'Masala Chai', 'Authentic spiced Indian tea', 4900, 'https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 5),
  ('Beverages', 'Mango Lassi', 'Thick and creamy mango yogurt drink', 7900, 'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 5),
  ('Beverages', 'Fresh Lemonade', 'Refreshing lemon drink with mint', 5900, 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=400', true, '[]'::jsonb, '["vegetarian","vegan"]'::jsonb, 5),
  ('Desserts', 'Gulab Jamun', '2 pieces of soft milk dumplings in sugar syrup', 8900, 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 5),
  ('Desserts', 'Kheer', 'Creamy rice pudding with cardamom and nuts', 9900, 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=400', true, '[]'::jsonb, '["vegetarian"]'::jsonb, 5),
  ('Desserts', 'Chocolate Brownie', 'Warm fudgy brownie with vanilla ice cream', 11900, 'https://images.unsplash.com/photo-1564355808539-22fda35bed7e?w=400', true, '["BESTSELLER"]'::jsonb, '["vegetarian"]'::jsonb, 8)
) AS item(category_name, name, description, price_cents, image_url, is_veg, tags, dietary, prep_time)
ON (mc.name = item.category_name)
WHERE NOT EXISTS (
  SELECT 1 FROM menu_items mi WHERE mi.name = item.name
);
