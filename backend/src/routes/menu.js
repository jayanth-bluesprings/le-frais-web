const { Router } = require('express');
const { pool } = require('../db');
const { optionalAuth } = require('../middleware/auth');
const { verifyAdmin } = require('../middleware/auth');

const router = Router();

// ─────────────────────────────────────────────────────────────────────────────
// Hardcoded fallback data (used if DB tables not yet seeded)
// ─────────────────────────────────────────────────────────────────────────────
const MENU_FALLBACK = [
  { id: 'app_1', name: 'French Fries Plain', description: 'Golden, crispy classic fries seasoned with sea salt.', price: 80, imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?q=80&w=800', category: 'Appetizers', isVeg: true, rating: 4.5, isAvailable: true, preparationTime: 10, dietary: ['vegetarian'] },
  { id: 'app_2', name: 'French Fries Peri Peri', description: 'Zesty fries tossed in our signature spicy peri-peri seasoning.', price: 90, imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?q=80&w=800', category: 'Appetizers', isVeg: true, tag: 'SPICY', rating: 4.7, isAvailable: true, preparationTime: 10, dietary: ['vegetarian'] },
  { id: 'app_3', name: 'Onion Rings', description: 'Classic battered onion rings, deep-fried to perfection.', price: 180, imageUrl: 'https://images.unsplash.com/photo-1639024471283-03518883512d?w=400', category: 'Appetizers', isVeg: true, rating: 4.6, isAvailable: true, preparationTime: 10, dietary: ['vegetarian'] },
  { id: 'app_4', name: 'Chicken Pop Corn', description: 'Bite-sized pieces of tender chicken, breaded and fried.', price: 210, imageUrl: 'https://images.unsplash.com/photo-1562967914-608f82629710?q=80&w=800', category: 'Appetizers', isVeg: false, tag: 'BESTSELLER', rating: 4.8, isAvailable: true, preparationTime: 15, dietary: [] },
  { id: 'app_5', name: 'Potato Bytes', description: 'Tater tots style crispy potato bites, perfect for snacking.', price: 90, imageUrl: 'https://images.unsplash.com/photo-1518013431117-eb1465fa5752?w=400', category: 'Appetizers', isVeg: true, rating: 4.4, isAvailable: true, preparationTime: 10, dietary: ['vegetarian'] },
  { id: 'app_6', name: 'Chicken Nuggets', description: 'Irresistibly juicy chicken nuggets with a crispy coating.', price: 200, imageUrl: 'https://images.unsplash.com/photo-1562967914-608f82629710?q=80&w=800', category: 'Appetizers', isVeg: false, rating: 4.7, isAvailable: true, preparationTime: 12, dietary: [] },
  { id: 'cs_1', name: 'Dragon Chicken', description: 'Sizzling chicken strips tossed in a spicy, tangy red sauce.', price: 280, imageUrl: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?q=80&w=800', category: 'Chinese Starters', isVeg: false, tag: "CHEF'S PICK", rating: 4.9, isAvailable: true, preparationTime: 20, dietary: [] },
  { id: 'cs_2', name: 'Chicken 65', description: 'Classic spicy, deep-fried chicken starter from South India.', price: 250, imageUrl: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?q=80&w=800', category: 'Chinese Starters', isVeg: false, rating: 4.8, isAvailable: true, preparationTime: 20, dietary: [] },
  { id: 'cs_3', name: 'Lemon Chicken', description: 'Crispy chicken pieces with a refreshing lemon-garlic glaze.', price: 250, imageUrl: 'https://images.unsplash.com/photo-1603496987351-f84a3ba5ec85?q=80&w=800', category: 'Chinese Starters', isVeg: false, rating: 4.7, isAvailable: true, preparationTime: 20, dietary: [] },
  { id: 'cs_4', name: 'Butter Garlic Prawns', description: 'Succulent prawns sautéed in a rich butter and garlic sauce.', price: 299, imageUrl: 'https://images.unsplash.com/photo-1559742811-822873691df8?q=80&w=800', category: 'Chinese Starters', isVeg: false, tag: 'PREMIUM', rating: 4.9, isAvailable: true, preparationTime: 25, dietary: [] },
  { id: 'cs_5', name: 'Veg Manchurian', description: 'Vegetable dumplings in a savory, soy-based gravy.', price: 100, imageUrl: 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?q=80&w=800', category: 'Chinese Starters', isVeg: true, rating: 4.6, isAvailable: true, preparationTime: 15, dietary: ['vegetarian'] },
  { id: 'cs_6', name: 'Chilli Paneer', description: 'Cubed cottage cheese tossed with bell peppers and chillies.', price: 210, imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?q=80&w=800', category: 'Chinese Starters', isVeg: true, rating: 4.8, isAvailable: true, preparationTime: 15, dietary: ['vegetarian'] },
  { id: 'mo_1', name: 'Chicken Steamed Momos', description: 'Traditional Himalayan dumplings filled with seasoned chicken.', price: 110, imageUrl: 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800', category: 'Momos', isVeg: false, rating: 4.7, isAvailable: true, preparationTime: 20, dietary: [] },
  { id: 'mo_2', name: 'Veg Steamed Momos', description: 'Delicate dumplings filled with finely chopped vegetables.', price: 80, imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', category: 'Momos', isVeg: true, rating: 4.8, isAvailable: true, preparationTime: 20, dietary: ['vegetarian'] },
  { id: 'mo_3', name: 'Paneer Momos', description: 'Cottage cheese and vegetable filled Himalayan dumplings.', price: 100, imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800', category: 'Momos', isVeg: true, rating: 4.7, isAvailable: true, preparationTime: 20, dietary: ['vegetarian'] },
  { id: 'mo_4', name: 'Prawn Momos', description: 'Succulent prawn-filled dumplings with ginger and garlic.', price: 130, imageUrl: 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800', category: 'Momos', isVeg: false, rating: 4.8, isAvailable: true, preparationTime: 22, dietary: [] },
  { id: 'mc_1', name: 'Chicken Biryani', description: 'Aromatic rice cooked with tender chicken and spices.', price: 280, imageUrl: 'https://images.unsplash.com/photo-1631632529867-8cdb32f40065?q=80&w=800', category: 'Main Course', isVeg: false, tag: 'BESTSELLER', rating: 4.9, isAvailable: true, preparationTime: 30, dietary: [] },
  { id: 'mc_2', name: 'Paneer Butter Masala', description: 'Soft paneer cubes in a rich and creamy tomato-based sauce.', price: 250, imageUrl: 'https://images.unsplash.com/photo-1596043556284-a17b73c3b0cf?q=80&w=800', category: 'Main Course', isVeg: true, rating: 4.8, isAvailable: true, preparationTime: 25, dietary: ['vegetarian'] },
  { id: 'mc_3', name: 'Mutton Keema', description: 'Minced mutton cooked with aromatic spices and served with naan.', price: 320, imageUrl: 'https://images.unsplash.com/photo-1585937421612-a42a90d53319?q=80&w=800', category: 'Main Course', isVeg: false, rating: 4.8, isAvailable: true, preparationTime: 35, dietary: [] },
  { id: 'mc_4', name: 'Chana Masala', description: 'Chickpeas cooked in a spiced tomato gravy.', price: 180, imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800', category: 'Main Course', isVeg: true, rating: 4.7, isAvailable: true, preparationTime: 20, dietary: ['vegetarian', 'vegan'] },
  { id: 'bv_1', name: 'Masala Chai', description: 'Traditional Indian tea with aromatic spices.', price: 60, imageUrl: 'https://images.unsplash.com/photo-1597318301808-1818f9f52be3?q=80&w=800', category: 'Beverages', isVeg: true, rating: 4.6, isAvailable: true, preparationTime: 5, dietary: ['vegetarian'] },
  { id: 'bv_2', name: 'Mango Lassi', description: 'Creamy yogurt-based drink with fresh mango pulp.', price: 120, imageUrl: 'https://images.unsplash.com/photo-1619575234778-43eb0b3fe2d8?q=80&w=800', category: 'Beverages', isVeg: true, rating: 4.7, isAvailable: true, preparationTime: 5, dietary: ['vegetarian'] },
  { id: 'bv_3', name: 'Fresh Lemonade', description: 'Refreshing freshly squeezed lemon juice with a hint of mint.', price: 80, imageUrl: 'https://images.unsplash.com/photo-1624856871945-fbf24f2e5c56?q=80&w=800', category: 'Beverages', isVeg: true, rating: 4.5, isAvailable: true, preparationTime: 5, dietary: ['vegetarian', 'vegan'] },
  { id: 'ds_1', name: 'Gulab Jamun', description: 'Soft cottage cheese dumplings soaked in sugar syrup.', price: 100, imageUrl: 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?q=80&w=800', category: 'Desserts', isVeg: true, rating: 4.8, isAvailable: true, preparationTime: 5, dietary: ['vegetarian'] },
  { id: 'ds_2', name: 'Kheer', description: 'Creamy rice pudding with nuts and dry fruits.', price: 90, imageUrl: 'https://images.unsplash.com/photo-1592195853828-11ac59244e90?q=80&w=800', category: 'Desserts', isVeg: true, rating: 4.7, isAvailable: true, preparationTime: 5, dietary: ['vegetarian'] },
  { id: 'ds_3', name: 'Chocolate Brownie', description: 'Rich and fudgy chocolate brownie served warm.', price: 120, imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?q=80&w=800', category: 'Desserts', isVeg: true, rating: 4.9, isAvailable: true, preparationTime: 8, dietary: ['vegetarian'] },
];

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

async function hasMenuItemsTable() {
  try {
    await pool.query('SELECT 1 FROM menu_items LIMIT 1');
    return true;
  } catch (_) {
    return false;
  }
}

function dbItemToApi(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description || '',
    // price_cents in DB → rupees for API (consistent with hardcoded data)
    price: Math.round(row.price_cents / 100),
    imageUrl: row.image_url || '',
    category: row.category_name || '',
    isVeg: row.is_vegetarian || false,
    isAvailable: row.is_available !== false,
    rating: parseFloat(row.rating) || 0,
    preparationTime: row.preparation_time || 15,
    dietary: Array.isArray(row.dietary) ? row.dietary : (row.dietary ? JSON.parse(row.dietary) : []),
    tags: Array.isArray(row.tags) ? row.tags : (row.tags ? JSON.parse(row.tags) : []),
    tag: row.tags && (Array.isArray(row.tags) ? row.tags[0] : JSON.parse(row.tags)[0]) || null,
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Routes
// ─────────────────────────────────────────────────────────────────────────────

// GET /api/menu/categories
router.get('/categories', async (req, res, next) => {
  try {
    const useDb = await hasMenuItemsTable();
    if (useDb) {
      const result = await pool.query(
        `SELECT id, name, description, image_url AS "imageUrl", display_order AS "displayOrder"
         FROM menu_categories WHERE is_active = true ORDER BY display_order ASC, name ASC`
      );
      if (result.rows.length > 0) {
        return res.json({ data: result.rows });
      }
    }

    // Fallback to hardcoded
    const cats = [...new Set(MENU_FALLBACK.map((i) => i.category))].map((c) => ({
      id: c,
      name: c,
    }));
    res.json({ data: cats });
  } catch (err) {
    next(err);
  }
});

// GET /api/menu/search?query=
router.get('/search', async (req, res, next) => {
  try {
    const { query } = req.query;
    if (!query || !query.trim()) return res.json({ data: [] });

    const useDb = await hasMenuItemsTable();
    if (useDb) {
      const result = await pool.query(
        `SELECT mi.*, mc.name AS category_name
         FROM menu_items mi
         LEFT JOIN menu_categories mc ON mc.id = mi.category_id
         WHERE mi.is_available = true
           AND (mi.name ILIKE $1 OR mi.description ILIKE $1
                OR mc.name ILIKE $1 OR mi.tags::text ILIKE $1)
         ORDER BY mi.display_order ASC, mi.name ASC
         LIMIT 50`,
        [`%${query}%`]
      );
      if (result.rows.length > 0) {
        return res.json({ data: result.rows.map(dbItemToApi) });
      }
    }

    const term = query.toLowerCase();
    const results = MENU_FALLBACK.filter(
      (i) =>
        i.name.toLowerCase().includes(term) ||
        (i.description || '').toLowerCase().includes(term) ||
        i.category.toLowerCase().includes(term)
    );
    res.json({ data: results });
  } catch (err) {
    next(err);
  }
});

// GET /api/menu/:itemId
router.get('/:itemId', async (req, res, next) => {
  try {
    const { itemId } = req.params;

    const useDb = await hasMenuItemsTable();
    if (useDb) {
      const result = await pool.query(
        `SELECT mi.*, mc.name AS category_name
         FROM menu_items mi
         LEFT JOIN menu_categories mc ON mc.id = mi.category_id
         WHERE mi.id = $1`,
        [itemId]
      );
      if (result.rows.length > 0) {
        return res.json({ data: dbItemToApi(result.rows[0]) });
      }
    }

    const item = MENU_FALLBACK.find((i) => i.id === itemId);
    if (!item) return res.status(404).json({ message: 'Menu item not found' });
    res.json({ data: item });
  } catch (err) {
    next(err);
  }
});

// GET /api/menu?categoryId=
router.get('/', async (req, res, next) => {
  try {
    const { categoryId, isVeg, search } = req.query;

    const useDb = await hasMenuItemsTable();
    if (useDb) {
      const conditions = ['mi.is_available = true'];
      const params = [];

      if (categoryId) {
        // Accept both UUID and category name
        params.push(categoryId);
        conditions.push(
          `(mi.category_id::text = $${params.length} OR mc.name = $${params.length})`
        );
      }
      if (isVeg === 'true') {
        conditions.push('mi.is_vegetarian = true');
      }
      if (search) {
        params.push(`%${search}%`);
        conditions.push(`(mi.name ILIKE $${params.length} OR mi.description ILIKE $${params.length})`);
      }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

      const result = await pool.query(
        `SELECT mi.*, mc.name AS category_name
         FROM menu_items mi
         LEFT JOIN menu_categories mc ON mc.id = mi.category_id
         ${where}
         ORDER BY mi.display_order ASC, mi.name ASC`,
        params
      );

      if (result.rows.length > 0 || categoryId) {
        return res.json({ data: result.rows.map(dbItemToApi) });
      }
    }

    // Fallback to hardcoded
    let items = MENU_FALLBACK;
    if (categoryId) {
      items = items.filter((i) => i.category === categoryId);
    }
    res.json({ data: items });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
