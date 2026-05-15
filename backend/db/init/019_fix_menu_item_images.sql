-- Fix image URLs for menu items with placeholder images.
-- Safe to re-run.

UPDATE menu_items
SET image_url = CASE name
  WHEN 'Aloo Ticky'                   THEN 'https://images.unsplash.com/photo-1660715683691-d1614d1dd361?q=80&w=800'
  WHEN 'Baby Corn Manchurian'         THEN 'https://images.unsplash.com/photo-1702705487239-10a1ca715454?q=80&w=800'
  WHEN 'Butter Garlic Chicken'        THEN 'https://images.unsplash.com/photo-1707056503922-91c9ebaf0774?q=80&w=800'
  WHEN 'Chicken Chilli Garlic Noodles' THEN 'https://images.unsplash.com/photo-1661537276190-b27bf63fd940?q=80&w=800'
  WHEN 'Chilli Baby Corn'             THEN 'https://images.unsplash.com/photo-1756821753481-31183e985c76?q=80&w=800'
  WHEN 'Chilli Egg'                   THEN 'https://images.unsplash.com/photo-1764315197254-94385571df22?q=80&w=800'
  WHEN 'Crispy Corn'                  THEN 'https://images.unsplash.com/photo-1575919094625-6c0fcda78000?q=80&w=800'
  WHEN 'Golden Prawns'                THEN 'https://images.unsplash.com/photo-1750680229991-726754d4d58b?q=80&w=800'
  WHEN 'CHICKEN FRIED MOMOS'          THEN 'https://images.unsplash.com/photo-1768046308289-469b32eeec5c?q=80&w=800'
  WHEN 'CHICKEN KUKURE MOMOS'         THEN 'https://images.unsplash.com/photo-1708782341487-6544f0d9efe8?q=80&w=800'
  WHEN 'CHICKEN CHILLI MOMOS'         THEN 'https://images.unsplash.com/photo-1757445060057-f86bbb3de1e2?q=80&w=800'
  WHEN 'FRIED MOMOS'                  THEN 'https://images.unsplash.com/photo-1768046308289-469b32eeec5c?q=80&w=800'
  WHEN 'GRAVY MOMOS'                  THEN 'https://images.unsplash.com/photo-1707528904025-5315e787958a?q=80&w=800'
  WHEN 'CHILLI MOMOS'                 THEN 'https://images.unsplash.com/photo-1647999019630-dabe1a837693?q=80&w=800'
  WHEN 'KURKURE MOMOS'                THEN 'https://images.unsplash.com/photo-1708782341487-6544f0d9efe8?q=80&w=800'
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
