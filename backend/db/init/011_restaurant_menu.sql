-- =============================================================
-- Phase 11: Replace generic seed data with the actual restaurant menu
-- All items default to daily_limit = 10; admin can edit per-item via Operations.
-- Safe to re-run: DELETE + INSERT pattern.
-- order_items.item_id is TEXT with no FK, so deleting menu_items is safe.
-- =============================================================

-- Clear existing items
DELETE FROM menu_items;

-- Remove old generic categories not in this restaurant's menu
DELETE FROM menu_categories
WHERE name NOT IN ('Appetizer', 'Chinese Starters', 'MOMOS Non Veg', 'MOMOS Veg', 'Burgers', 'Noodles', 'Rice');

-- Upsert the 7 restaurant categories (name is UNIQUE)
INSERT INTO menu_categories (name, display_order) VALUES
  ('Appetizer',        10),
  ('Chinese Starters', 20),
  ('MOMOS Non Veg',    30),
  ('MOMOS Veg',        40),
  ('Burgers',          50),
  ('Noodles',          60),
  ('Rice',             70)
ON CONFLICT (name) DO UPDATE SET display_order = EXCLUDED.display_order, updated_at = NOW();

-- Insert all items with daily_limit = 10 (admin can adjust per-item later)
INSERT INTO menu_items (category_id, name, price_cents, image_url, is_vegetarian, is_available, daily_limit)
SELECT mc.id, item.name, item.price_cents, item.image_url, item.is_veg, true, 10
FROM menu_categories mc
JOIN (VALUES
  -- Appetizer
  ('Appetizer','French Fries Plain',         8000, 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?q=80&w=800',                                                      true),
  ('Appetizer','French Fries Peri Peri',     9000, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSUkIApuV5WMcEcBbxPp7w1Qj3UtJxCbrspWA&s',                              true),
  ('Appetizer','Onion Rings',               18000, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTt97Ljw5a9emkaWYZtwEN8JHiBUqlyBImhhg&s',                              true),
  ('Appetizer','Chicken Pop Corn',          21000, 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=800',                                                      false),
  ('Appetizer','Potato Bytes',               9000, 'https://images.unsplash.com/photo-1623238913973-21e45cced554?q=80&w=800',                                                      true),
  ('Appetizer','Chicken nugets',            20000, 'https://images.unsplash.com/photo-1562967914-608f82629710?q=80&w=800',                                                         false),
  -- Chinese Starters
  ('Chinese Starters','Dragon Chicken',         28000, 'https://images.unsplash.com/photo-1525755662778-989d0524087e?q=80&w=800',  false),
  ('Chinese Starters','Chicken 65',             25000, 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?q=80&w=800',  false),
  ('Chinese Starters','Lemon Chicken',          25000, 'https://images.unsplash.com/photo-1603496987351-f84a3ba5ec85?q=80&w=800',  false),
  ('Chinese Starters','Butter Garlic Chicken',  28000, 'https://images.unsplash.com/photo-1525755662778-989d0524087e?q=80&w=800',  false),
  ('Chinese Starters','Chilli Chicken',         25000, 'https://images.unsplash.com/photo-1525755662778-989d0524087e?q=80&w=800',  false),
  ('Chinese Starters','Chicken Mejestic',       28000, 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?q=80&w=800',  false),
  ('Chinese Starters','Butter Garlic Prawns',   29900, 'https://images.unsplash.com/photo-1559742811-822873691df8?q=80&w=800',     false),
  ('Chinese Starters','Golden Prawns',          24900, 'https://images.unsplash.com/photo-1559742811-822873691df8?q=80&w=800',     false),
  ('Chinese Starters','Chilli Prawns',          24900, 'https://images.unsplash.com/photo-1559742811-822873691df8?q=80&w=800',     false),
  ('Chinese Starters','Chilli Egg',             19000, 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?q=80&w=800',  false),
  ('Chinese Starters','Veg Manchurian',         10000, 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?q=80&w=800',     true),
  ('Chinese Starters','Baby Corn Manchurian',   18000, 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?q=80&w=800',     true),
  ('Chinese Starters','Chilli Baby Corn',       18000, 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?q=80&w=800',  true),
  ('Chinese Starters','Chilli Panner',          21000, 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?q=80&w=800',  true),
  ('Chinese Starters','Chilli Mashroom',        21000, 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?q=80&w=800',     true),
  ('Chinese Starters','Crispy Corn',            26000, 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?q=80&w=800',     true),
  ('Chinese Starters','Honey Chilli Potato',    26000, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSUkIApuV5WMcEcBbxPp7w1Qj3UtJxCbrspWA&s', true),
  -- MOMOS Non Veg
  ('MOMOS Non Veg','CHICKEN STEAMED MOMOS',    11000, 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800', false),
  ('MOMOS Non Veg','CHICKEN FRIED MOMOS',      12000, 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800', false),
  ('MOMOS Non Veg','CHICKEN CHILLI MOMOS',     14000, 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800', false),
  ('MOMOS Non Veg','CHICKEN KUKURE MOMOS',     18000, 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800', false),
  ('MOMOS Non Veg','CHICKEN PERI PERI MOMOS',  16000, 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800', false),
  -- MOMOS Veg
  ('MOMOS Veg','STEAMED MOMOS',          8000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','FRIED MOMOS',            9000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','CHILLI MOMOS',          12000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','GRAVY MOMOS',           12000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','KURKURE MOMOS',         13000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','PERI PERI MOMOS',       11000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','PANEER STEAMED MOMOS',  11000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','PANEER CHILLI MOMOS',   14000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','PANEER FRY MOMOS',      12000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','PANEER GRAVY MOMOS',    14000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','PANEER KURKURE MOMOS',  18000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  ('MOMOS Veg','PANEER PERI PERI MOMOS',16000, 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', true),
  -- Burgers
  ('Burgers','Veg Crispy',           7000, 'https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=800', true),
  ('Burgers','Aloo Ticky',           9000, 'https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=800', true),
  ('Burgers','Paneer Ticky',        11000, 'https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=800', true),
  ('Burgers','Chicken Ticky',       11000, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=800', false),
  ('Burgers','Chicken Double Dekker',19900,'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=800', false),
  -- Noodles
  ('Noodles','Veg Hakka Noodles',          8000, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=800',  true),
  ('Noodles','Veg Mushroom Noodles',       9000, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=800',  true),
  ('Noodles','Veg Panner Noodles',        11000, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=800',  true),
  ('Noodles','Veg Schezwan Noodles',       8000, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=800',  true),
  ('Noodles','Veg Chilli Garlic Noodles',  9000, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=800',  true),
  ('Noodles','Veg Manchurian Noodles',     8000, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=800',  true),
  ('Noodles','Egg Noodles',               8000, 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=800',  false),
  ('Noodles','Chicken Hakka Noodles',      9000, 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?q=80&w=800',  false),
  ('Noodles','Chicken Mushroom Noodles',   9000, 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?q=80&w=800',  false),
  ('Noodles','Chicken schezwan Noodles',   9000, 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?q=80&w=800',  false),
  ('Noodles','Prawn Noodles',             19000, 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?q=80&w=800',  false),
  ('Noodles','Chicken Chilli Garlic Noodles',9900,'https://images.unsplash.com/photo-1526318896980-cf78c088247c?q=80&w=800', false),
  ('Noodles','Chicken Triple Noodles',    11000, 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?q=80&w=800',  false),
  -- Rice
  ('Rice','Egg Rice',                  8000, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=800',                                      false),
  ('Rice','Chicken Fried Rice',        9900, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=800',                                      false),
  ('Rice','Chicken Schezwan Fried Rice',11000,'https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=800',                                     false),
  ('Rice','Prawns Fried Rice',        19000, 'https://images.unsplash.com/photo-1559742811-822873691df8?q=80&w=800',                                         false),
  ('Rice','Chicken Mexican',          12000, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=800',                                      false),
  ('Rice','Chicken Triple Rice',      12000, 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=800',                                      false),
  ('Rice','Veg Panner Fried Rice',    11000, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfeUzevM7ZwGohWi79gbdaV2fLT-_i_cg4pg&s',               true),
  ('Rice','Veg Mushroom Rice',         9900, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfeUzevM7ZwGohWi79gbdaV2fLT-_i_cg4pg&s',               true),
  ('Rice','Veg Fried Rice',            8000, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfeUzevM7ZwGohWi79gbdaV2fLT-_i_cg4pg&s',               true),
  ('Rice','Veg Chilli Garlic Rice',    9000, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfeUzevM7ZwGohWi79gbdaV2fLT-_i_cg4pg&s',               true),
  ('Rice','Veg Manchurian Rice',       9000, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfeUzevM7ZwGohWi79gbdaV2fLT-_i_cg4pg&s',               true),
  ('Rice','Veg Schezwan Rice',         9000, 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfeUzevM7ZwGohWi79gbdaV2fLT-_i_cg4pg&s',               true)
) AS item(category_name, name, price_cents, image_url, is_veg)
ON (mc.name = item.category_name);
