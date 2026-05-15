-- Fix image URLs for menu items whose earlier Unsplash links can fail to render.
-- Safe to re-run.

UPDATE menu_items
SET image_url = CASE name
  WHEN 'Aloo Ticky' THEN 'https://placehold.co/800x520/f0fdf4/166534.png?text=Aloo+Ticky'
  WHEN 'Baby Corn Manchurian' THEN 'https://placehold.co/800x520/f0fdf4/166534.png?text=Baby+Corn+Manchurian'
  WHEN 'Butter Garlic Chicken' THEN 'https://placehold.co/800x520/fff7ed/9a3412.png?text=Butter+Garlic+Chicken'
  WHEN 'Chicken Chilli Garlic Noodles' THEN 'https://placehold.co/800x520/fff7ed/9a3412.png?text=Chicken+Chilli+Garlic+Noodles'
  WHEN 'Chilli Baby Corn' THEN 'https://placehold.co/800x520/f0fdf4/166534.png?text=Chilli+Baby+Corn'
  WHEN 'Chilli Egg' THEN 'https://placehold.co/800x520/fff7ed/c2410c.png?text=Chilli+Egg'
  WHEN 'Crispy Corn' THEN 'https://placehold.co/800x520/fefce8/854d0e.png?text=Crispy+Corn'
  WHEN 'Golden Prawns' THEN 'https://placehold.co/800x520/ecfeff/155e75.png?text=Golden+Prawns'
  WHEN 'CHICKEN FRIED MOMOS' THEN 'https://placehold.co/800x520/fff7ed/9a3412.png?text=Chicken+Fried+Momos'
  WHEN 'CHICKEN KUKURE MOMOS' THEN 'https://placehold.co/800x520/fff7ed/9a3412.png?text=Chicken+Kukure+Momos'
  WHEN 'CHICKEN CHILLI MOMOS' THEN 'https://placehold.co/800x520/fef2f2/b91c1c.png?text=Chicken+Chilli+Momos'
  WHEN 'FRIED MOMOS' THEN 'https://placehold.co/800x520/f0fdf4/166534.png?text=Fried+Momos'
  WHEN 'GRAVY MOMOS' THEN 'https://placehold.co/800x520/f0fdf4/166534.png?text=Gravy+Momos'
  WHEN 'CHILLI MOMOS' THEN 'https://placehold.co/800x520/f0fdf4/166534.png?text=Chilli+Momos'
  WHEN 'KURKURE MOMOS' THEN 'https://placehold.co/800x520/f0fdf4/166534.png?text=Kurkure+Momos'
  ELSE image_url
END
WHERE name IN (
  'Aloo Ticky',
  'Baby Corn Manchurian',
  'Butter Garlic Chicken',
  'Chicken Chilli Garlic Noodles',
  'Chilli Baby Corn',
  'Chilli Egg',
  'Crispy Corn',
  'Golden Prawns',
  'CHICKEN FRIED MOMOS',
  'CHICKEN KUKURE MOMOS',
  'CHICKEN CHILLI MOMOS',
  'FRIED MOMOS',
  'GRAVY MOMOS',
  'CHILLI MOMOS',
  'KURKURE MOMOS'
);
