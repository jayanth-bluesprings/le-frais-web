const express = require('express');

const router = express.Router();

// ─────────────────────────────────────────────────────────────────────────────
// Menu Data (Hard-coded for now, can be moved to database later)
// ─────────────────────────────────────────────────────────────────────────────

const MENU_DATA = [
  // Appetizers
  {
    id: 'app_1',
    name: 'French Fries Plain',
    description: 'Golden, crispy classic fries seasoned with sea salt.',
    price: 80,
    imageUrl: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?q=80&w=800',
    category: 'Appetizers',
    isVeg: true,
    rating: 4.5,
  },
  {
    id: 'app_2',
    name: 'French Fries Peri Peri',
    description: 'Zesty fries tossed in our signature spicy peri-peri seasoning.',
    price: 90,
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSUkIApuV5WMcEcBbxPp7w1Qj3UtJxCbrspWA&s',
    category: 'Appetizers',
    isVeg: true,
    tag: 'SPICY',
    rating: 4.7,
  },
  {
    id: 'app_3',
    name: 'Onion Rings',
    description: 'Classic battered onion rings, deep-fried to perfection.',
    price: 180,
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTt97Ljw5a9emkaWYZtwEN8JHiBUqlyBImhhg&s',
    category: 'Appetizers',
    isVeg: true,
    rating: 4.6,
  },
  {
    id: 'app_4',
    name: 'Chicken Pop Corn',
    description: 'Bite-sized pieces of tender chicken, breaded and fried.',
    price: 210,
    imageUrl: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=800',
    category: 'Appetizers',
    isVeg: false,
    tag: 'BESTSELLER',
    rating: 4.8,
  },
  {
    id: 'app_5',
    name: 'Potato Bytes',
    description: 'Tater tots style crispy potato bites, perfect for snacking.',
    price: 90,
    imageUrl: 'https://images.unsplash.com/photo-1623238913973-21e45cced554?q=80&w=800',
    category: 'Appetizers',
    isVeg: true,
    rating: 4.4,
  },
  {
    id: 'app_6',
    name: 'Chicken Nuggets',
    description: 'Irresistibly juicy chicken nuggets with a crispy coating.',
    price: 200,
    imageUrl: 'https://images.unsplash.com/photo-1562967914-608f82629710?q=80&w=800',
    category: 'Appetizers',
    isVeg: false,
    rating: 4.7,
  },

  // Chinese Starters
  {
    id: 'cs_1',
    name: 'Dragon Chicken',
    description: 'Sizzling chicken strips tossed in a spicy, tangy red sauce.',
    price: 280,
    imageUrl: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?q=80&w=800',
    category: 'Chinese Starters',
    isVeg: false,
    tag: "CHEF'S PICK",
    rating: 4.9,
  },
  {
    id: 'cs_2',
    name: 'Chicken 65',
    description: 'Classic spicy, deep-fried chicken starter from South India.',
    price: 250,
    imageUrl: 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?q=80&w=800',
    category: 'Chinese Starters',
    isVeg: false,
    rating: 4.8,
  },
  {
    id: 'cs_3',
    name: 'Lemon Chicken',
    description: 'Crispy chicken pieces with a refreshing lemon-garlic glaze.',
    price: 250,
    imageUrl: 'https://images.unsplash.com/photo-1603496987351-f84a3ba5ec85?q=80&w=800',
    category: 'Chinese Starters',
    isVeg: false,
    rating: 4.7,
  },
  {
    id: 'cs_4',
    name: 'Butter Garlic Prawns',
    description: 'Succulent prawns sautéed in a rich butter and garlic sauce.',
    price: 299,
    imageUrl: 'https://images.unsplash.com/photo-1559742811-822873691df8?q=80&w=800',
    category: 'Chinese Starters',
    isVeg: false,
    tag: 'PREMIUM',
    rating: 4.9,
  },
  {
    id: 'cs_5',
    name: 'Veg Manchurian',
    description: 'Vegetable dumplings in a savory, soy-based gravy.',
    price: 100,
    imageUrl: 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?q=80&w=800',
    category: 'Chinese Starters',
    isVeg: true,
    rating: 4.6,
  },
  {
    id: 'cs_6',
    name: 'Chilli Paneer',
    description: 'Cubed cottage cheese tossed with bell peppers and chillies.',
    price: 210,
    imageUrl: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?q=80&w=800',
    category: 'Chinese Starters',
    isVeg: true,
    rating: 4.8,
  },

  // Momos
  {
    id: 'mo_1',
    name: 'Chicken Steamed Momos',
    description: 'Traditional Himalayan dumplings filled with seasoned chicken.',
    price: 110,
    imageUrl: 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800',
    category: 'Momos',
    isVeg: false,
    rating: 4.7,
  },
  {
    id: 'mo_2',
    name: 'Veg Steamed Momos',
    description: 'Delicate dumplings filled with finely chopped vegetables.',
    price: 80,
    imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800',
    category: 'Momos',
    isVeg: true,
    rating: 4.8,
  },
  {
    id: 'mo_3',
    name: 'Paneer Momos',
    description: 'Cottage cheese and vegetable filled Himalayan dumplings.',
    price: 100,
    imageUrl: 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800',
    category: 'Momos',
    isVeg: true,
    rating: 4.7,
  },
  {
    id: 'mo_4',
    name: 'Prawn Momos',
    description: 'Succulent prawn-filled dumplings with ginger and garlic.',
    price: 130,
    imageUrl: 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800',
    category: 'Momos',
    isVeg: false,
    rating: 4.8,
  },

  // Main Course
  {
    id: 'mc_1',
    name: 'Chicken Biryani',
    description: 'Aromatic rice cooked with tender chicken and spices.',
    price: 280,
    imageUrl: 'https://images.unsplash.com/photo-1631632529867-8cdb32f40065?q=80&w=800',
    category: 'Main Course',
    isVeg: false,
    tag: 'BESTSELLER',
    rating: 4.9,
  },
  {
    id: 'mc_2',
    name: 'Paneer Butter Masala',
    description: 'Soft paneer cubes in a rich and creamy tomato-based sauce.',
    price: 250,
    imageUrl: 'https://images.unsplash.com/photo-1596043556284-a17b73c3b0cf?q=80&w=800',
    category: 'Main Course',
    isVeg: true,
    rating: 4.8,
  },
  {
    id: 'mc_3',
    name: 'Mutton Keema',
    description: 'Minced mutton cooked with aromatic spices and served with naan.',
    price: 320,
    imageUrl: 'https://images.unsplash.com/photo-1585937421612-a42a90d53319?q=80&w=800',
    category: 'Main Course',
    isVeg: false,
    rating: 4.8,
  },
  {
    id: 'mc_4',
    name: 'Chana Masala',
    description: 'Chickpeas cooked in a spiced tomato gravy.',
    price: 180,
    imageUrl: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?q=80&w=800',
    category: 'Main Course',
    isVeg: true,
    rating: 4.7,
  },

  // Beverages
  {
    id: 'bv_1',
    name: 'Masala Chai',
    description: 'Traditional Indian tea with aromatic spices.',
    price: 60,
    imageUrl: 'https://images.unsplash.com/photo-1597318301808-1818f9f52be3?q=80&w=800',
    category: 'Beverages',
    isVeg: true,
    rating: 4.6,
  },
  {
    id: 'bv_2',
    name: 'Mango Lassi',
    description: 'Creamy yogurt-based drink with fresh mango pulp.',
    price: 120,
    imageUrl: 'https://images.unsplash.com/photo-1619575234778-43eb0b3fe2d8?q=80&w=800',
    category: 'Beverages',
    isVeg: true,
    rating: 4.7,
  },
  {
    id: 'bv_3',
    name: 'Fresh Lemonade',
    description: 'Refreshing freshly squeezed lemon juice with a hint of mint.',
    price: 80,
    imageUrl: 'https://images.unsplash.com/photo-1624856871945-fbf24f2e5c56?q=80&w=800',
    category: 'Beverages',
    isVeg: true,
    rating: 4.5,
  },

  // Desserts
  {
    id: 'ds_1',
    name: 'Gulab Jamun',
    description: 'Soft cottage cheese dumplings soaked in sugar syrup.',
    price: 100,
    imageUrl: 'https://images.unsplash.com/photo-1571115177098-24ec42ed204d?q=80&w=800',
    category: 'Desserts',
    isVeg: true,
    rating: 4.8,
  },
  {
    id: 'ds_2',
    name: 'Kheer',
    description: 'Creamy rice pudding with nuts and dry fruits.',
    price: 90,
    imageUrl: 'https://images.unsplash.com/photo-1592195853828-11ac59244e90?q=80&w=800',
    category: 'Desserts',
    isVeg: true,
    rating: 4.7,
  },
  {
    id: 'ds_3',
    name: 'Chocolate Brownie',
    description: 'Rich and fudgy chocolate brownie served warm.',
    price: 120,
    imageUrl: 'https://images.unsplash.com/photo-1607623814075-e51df1bdc82f?q=80&w=800',
    category: 'Desserts',
    isVeg: true,
    rating: 4.9,
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Endpoints
// ─────────────────────────────────────────────────────────────────────────────

/// GET /menu - Get all menu items or filter by category
router.get('/', (req, res) => {
  try {
    const { categoryId } = req.query;

    let items = MENU_DATA;
    if (categoryId) {
      items = items.filter((item) => item.category === categoryId);
    }

    res.json({
      data: items,
    });
  } catch (err) {
    console.error('Error fetching menu:', err);
    res.status(500).json({ error: 'Failed to fetch menu items' });
  }
});

/// GET /menu/categories - Get all unique categories
router.get('/categories', (req, res) => {
  try {
    const categories = [...new Set(MENU_DATA.map((item) => item.category))].map((category) => ({
      id: category,
      name: category,
    }));

    res.json({
      data: categories,
    });
  } catch (err) {
    console.error('Error fetching categories:', err);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

/// GET /menu/search - Search menu items by name or description
router.get('/search', (req, res) => {
  try {
    const { query } = req.query;

    if (!query || query.trim().length === 0) {
      return res.json({ data: [] });
    }

    const searchTerm = query.toLowerCase();
    const results = MENU_DATA.filter(
      (item) =>
        item.name.toLowerCase().includes(searchTerm) ||
        item.description.toLowerCase().includes(searchTerm) ||
        item.category.toLowerCase().includes(searchTerm)
    );

    res.json({
      data: results,
    });
  } catch (err) {
    console.error('Error searching menu:', err);
    res.status(500).json({ error: 'Failed to search menu items' });
  }
});

/// GET /menu/:itemId - Get a specific menu item
router.get('/:itemId', (req, res) => {
  try {
    const { itemId } = req.params;
    const item = MENU_DATA.find((i) => i.id === itemId);

    if (!item) {
      return res.status(404).json({ error: 'Menu item not found' });
    }

    res.json({
      data: item,
    });
  } catch (err) {
    console.error('Error fetching menu item:', err);
    res.status(500).json({ error: 'Failed to fetch menu item' });
  }
});

module.exports = router;
