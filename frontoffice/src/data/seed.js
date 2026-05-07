import { addMinutes, subDays } from 'date-fns'

export const STORAGE_KEY = 'masterpos:v2'

function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
}

export function createSeedState() {
  const categories = [
    { id: 'cat_all', name: 'All items', sort: 0 },
    { id: 'cat_appetizer', name: 'Appetizer', sort: 10 },
    { id: 'cat_chinese', name: 'Chinese Starters', sort: 20 },
    { id: 'cat_momos_nonveg', name: 'MOMOS Non Veg', sort: 30 },
    { id: 'cat_momos_veg', name: 'MOMOS Veg', sort: 40 },
    { id: 'cat_burgers', name: 'Burgers', sort: 50 },
    { id: 'cat_noodles', name: 'Noodles', sort: 60 },
    { id: 'cat_rice', name: 'Rice', sort: 70 },
  ]

  // ─── Appetizers ───────────────────────────────────────────────────────────────
  const img_french_fries_plain     = 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?q=80&w=800'
  const img_french_fries_peri_peri = 'https://images.unsplash.com/photo-1631515243349-e0cb75fb8d3a?q=80&w=800'
  const img_onion_rings            = 'https://images.unsplash.com/photo-1639024471283-03518883512d?q=80&w=800'
  const img_chicken_popcorn        = 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=800'
  const img_potato_bytes           = 'https://images.unsplash.com/photo-1623238913973-21e45cced554?q=80&w=800'
  const img_chicken_nuggets        = 'https://images.unsplash.com/photo-1562967914-608f82629710?q=80&w=800'

  // ─── Chinese Starters ─────────────────────────────────────────────────────────
  const img_dragon_chicken         = 'https://images.unsplash.com/photo-1525755662778-989d0524087e?q=80&w=800'
  const img_chicken_65             = 'https://images.unsplash.com/photo-1610057099443-fde8c4d50f91?q=80&w=800'
  const img_lemon_chicken          = 'https://images.unsplash.com/photo-1603496987351-f84a3ba5ec85?q=80&w=800'
  const img_butter_garlic_chicken  = 'https://images.unsplash.com/photo-1604908702735-aa68f745898a?q=80&w=800'
  const img_chilli_chicken         = 'https://images.unsplash.com/photo-1601050690597-df0568f70950?q=80&w=800'
  const img_butter_garlic_prawns   = 'https://images.unsplash.com/photo-1559742811-822873691df8?q=80&w=800'
  const img_golden_prawns          = 'https://images.unsplash.com/photo-1565557623262-b51531fb9178?q=80&w=800'
  const img_chilli_prawns          = 'https://images.unsplash.com/photo-1534482421-64566f976cfa?q=80&w=800'
  const img_chilli_egg             = 'https://images.unsplash.com/photo-1617196034183-421b4040d20d?q=80&w=800'
  const img_veg_manchurian         = 'https://images.unsplash.com/photo-1541696432-82c6da8ce7bf?q=80&w=800'
  const img_baby_corn              = 'https://images.unsplash.com/photo-1512621776951-a57ef161e8c0?q=80&w=800'
  const img_chilli_paneer          = 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?q=80&w=800'
  const img_chilli_mushroom        = 'https://images.unsplash.com/photo-1547592180-85f173990554?q=80&w=800'
  const img_crispy_corn            = 'https://images.unsplash.com/photo-1627482776-7e33e0c0e4a7?q=80&w=800'
  const img_honey_chilli_potato    = 'https://images.unsplash.com/photo-1574484284002-952d92456975?q=80&w=800'

  // ─── Momos ────────────────────────────────────────────────────────────────────
  const img_momos_steamed          = 'https://images.unsplash.com/photo-1625220194771-7ebdea0b70b9?q=80&w=800'
  const img_momos_fried            = 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?q=80&w=800'
  const img_momos_chilli           = 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?q=80&w=800'
  const img_veg_momos_steamed      = 'https://images.unsplash.com/photo-1534422298391-e4f8c170db76?q=80&w=800'

  // ─── Burgers ──────────────────────────────────────────────────────────────────
  const img_veg_crispy_burger      = 'https://images.unsplash.com/photo-1550547660-d9450f859349?q=80&w=800'
  const img_aloo_tikki_burger      = 'https://images.unsplash.com/photo-1553979459-d2229ba7433a?q=80&w=800'
  const img_paneer_burger          = 'https://images.unsplash.com/photo-1561758033-d89a9ad46330?q=80&w=800'
  const img_chicken_tikki_burger   = 'https://images.unsplash.com/photo-1571091718767-18b5b1457add?q=80&w=800'
  const img_chicken_double_dekker  = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?q=80&w=800'

  // ─── Noodles ──────────────────────────────────────────────────────────────────
  const img_veg_hakka_noodles      = 'https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=800'
  const img_veg_mushroom_noodles   = 'https://images.unsplash.com/photo-1557872943-16a5ac26437e?q=80&w=800'
  const img_veg_paneer_noodles     = 'https://images.unsplash.com/photo-1504474397580-7338c7cef8e0?q=80&w=800'
  const img_egg_noodles            = 'https://images.unsplash.com/photo-1633352617182-94cc23b5e3c5?q=80&w=800'
  const img_chicken_noodles        = 'https://images.unsplash.com/photo-1526318896980-cf78c088247c?q=80&w=800'
  const img_prawn_noodles          = 'https://images.unsplash.com/photo-1599482144396-c03f77f89b0d?q=80&w=800'

  // ─── Rice ─────────────────────────────────────────────────────────────────────
  const img_chicken_fried_rice     = 'https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=800'
  const img_egg_fried_rice         = 'https://images.unsplash.com/photo-1546549032-9571cd6b27df?q=80&w=800'
  const img_prawn_fried_rice       = 'https://images.unsplash.com/photo-1559742811-822873691df8?q=80&w=800'
  const img_veg_paneer_fried_rice  = 'https://images.unsplash.com/photo-1512058454905-6b841e7ad132?q=80&w=800'
  const img_veg_mushroom_rice      = 'https://images.unsplash.com/photo-1593560708920-61dd98c46a4e?q=80&w=800'
  const img_veg_fried_rice         = 'https://images.unsplash.com/photo-1560717789-898c49c89bfd?q=80&w=800'

  const items = [
    // ── Appetizer ──────────────────────────────────────────────────────────────
    { id: uid('itm'), name: 'French Fries Plain',     categoryId: 'cat_appetizer', price: 80,  isVeg: true,  isActive: true, imageUrl: img_french_fries_plain },
    { id: uid('itm'), name: 'French Fries Peri Peri', categoryId: 'cat_appetizer', price: 90,  isVeg: true,  isActive: true, imageUrl: img_french_fries_peri_peri },
    { id: uid('itm'), name: 'Onion Rings',            categoryId: 'cat_appetizer', price: 180, isVeg: true,  isActive: true, imageUrl: img_onion_rings },
    { id: uid('itm'), name: 'Chicken Pop Corn',       categoryId: 'cat_appetizer', price: 210, isVeg: false, isActive: true, imageUrl: img_chicken_popcorn },
    { id: uid('itm'), name: 'Potato Bytes',           categoryId: 'cat_appetizer', price: 90,  isVeg: true,  isActive: true, imageUrl: img_potato_bytes },
    { id: uid('itm'), name: 'Chicken nugets',         categoryId: 'cat_appetizer', price: 200, isVeg: false, isActive: true, imageUrl: img_chicken_nuggets },

    // ── Chinese Starters ───────────────────────────────────────────────────────
    { id: uid('itm'), name: 'Dragon Chicken',        categoryId: 'cat_chinese', price: 280, isVeg: false, isActive: true, imageUrl: img_dragon_chicken },
    { id: uid('itm'), name: 'Chicken 65',            categoryId: 'cat_chinese', price: 250, isVeg: false, isActive: true, imageUrl: img_chicken_65 },
    { id: uid('itm'), name: 'Lemon Chicken',         categoryId: 'cat_chinese', price: 250, isVeg: false, isActive: true, imageUrl: img_lemon_chicken },
    { id: uid('itm'), name: 'Butter Garlic Chicken', categoryId: 'cat_chinese', price: 280, isVeg: false, isActive: true, imageUrl: img_butter_garlic_chicken },
    { id: uid('itm'), name: 'Chilli Chicken',        categoryId: 'cat_chinese', price: 250, isVeg: false, isActive: true, imageUrl: img_chilli_chicken },
    { id: uid('itm'), name: 'Chicken Mejestic',      categoryId: 'cat_chinese', price: 280, isVeg: false, isActive: true, imageUrl: img_chicken_65 },
    { id: uid('itm'), name: 'Butter Garlic Prawns',  categoryId: 'cat_chinese', price: 299, isVeg: false, isActive: true, imageUrl: img_butter_garlic_prawns },
    { id: uid('itm'), name: 'Golden Prawns',         categoryId: 'cat_chinese', price: 249, isVeg: false, isActive: true, imageUrl: img_golden_prawns },
    { id: uid('itm'), name: 'Chilli Prawns',         categoryId: 'cat_chinese', price: 249, isVeg: false, isActive: true, imageUrl: img_chilli_prawns },
    { id: uid('itm'), name: 'Chilli Egg',            categoryId: 'cat_chinese', price: 190, isVeg: false, isActive: true, imageUrl: img_chilli_egg },
    { id: uid('itm'), name: 'Veg Manchurian',        categoryId: 'cat_chinese', price: 100, isVeg: true,  isActive: true, imageUrl: img_veg_manchurian },
    { id: uid('itm'), name: 'Baby Corn Manchurian',  categoryId: 'cat_chinese', price: 180, isVeg: true,  isActive: true, imageUrl: img_baby_corn },
    { id: uid('itm'), name: 'Chilli Baby Corn',      categoryId: 'cat_chinese', price: 180, isVeg: true,  isActive: true, imageUrl: img_baby_corn },
    { id: uid('itm'), name: 'Chilli Panner',         categoryId: 'cat_chinese', price: 210, isVeg: true,  isActive: true, imageUrl: img_chilli_paneer },
    { id: uid('itm'), name: 'Chilli Mashroom',       categoryId: 'cat_chinese', price: 210, isVeg: true,  isActive: true, imageUrl: img_chilli_mushroom },
    { id: uid('itm'), name: 'Crispy Corn',           categoryId: 'cat_chinese', price: 260, isVeg: true,  isActive: true, imageUrl: img_crispy_corn },
    { id: uid('itm'), name: 'Honey Chilli Potato',   categoryId: 'cat_chinese', price: 260, isVeg: true,  isActive: true, imageUrl: img_honey_chilli_potato },

    // ── MOMOS Non Veg ──────────────────────────────────────────────────────────
    { id: uid('itm'), name: 'CHICKEN STEAMED MOMOS',   categoryId: 'cat_momos_nonveg', price: 110, isVeg: false, isActive: true, imageUrl: img_momos_steamed },
    { id: uid('itm'), name: 'CHICKEN FRIED MOMOS',     categoryId: 'cat_momos_nonveg', price: 120, isVeg: false, isActive: true, imageUrl: img_momos_fried },
    { id: uid('itm'), name: 'CHICKEN CHILLI MOMOS',    categoryId: 'cat_momos_nonveg', price: 140, isVeg: false, isActive: true, imageUrl: img_momos_chilli },
    { id: uid('itm'), name: 'CHICKEN KUKURE MOMOS',    categoryId: 'cat_momos_nonveg', price: 180, isVeg: false, isActive: true, imageUrl: img_momos_fried },
    { id: uid('itm'), name: 'CHICKEN PERI PERI MOMOS', categoryId: 'cat_momos_nonveg', price: 160, isVeg: false, isActive: true, imageUrl: img_momos_chilli },

    // ── MOMOS Veg ──────────────────────────────────────────────────────────────
    { id: uid('itm'), name: 'STEAMED MOMOS',         categoryId: 'cat_momos_veg', price: 80,  isVeg: true, isActive: true, imageUrl: img_veg_momos_steamed },
    { id: uid('itm'), name: 'FRIED MOMOS',           categoryId: 'cat_momos_veg', price: 90,  isVeg: true, isActive: true, imageUrl: img_momos_fried },
    { id: uid('itm'), name: 'CHILLI MOMOS',          categoryId: 'cat_momos_veg', price: 120, isVeg: true, isActive: true, imageUrl: img_momos_chilli },
    { id: uid('itm'), name: 'GRAVY MOMOS',           categoryId: 'cat_momos_veg', price: 120, isVeg: true, isActive: true, imageUrl: img_momos_chilli },
    { id: uid('itm'), name: 'KURKURE MOMOS',         categoryId: 'cat_momos_veg', price: 130, isVeg: true, isActive: true, imageUrl: img_momos_fried },
    { id: uid('itm'), name: 'PERI PERI MOMOS',       categoryId: 'cat_momos_veg', price: 110, isVeg: true, isActive: true, imageUrl: img_momos_fried },
    { id: uid('itm'), name: 'PANEER STEAMED MOMOS',  categoryId: 'cat_momos_veg', price: 110, isVeg: true, isActive: true, imageUrl: img_veg_momos_steamed },
    { id: uid('itm'), name: 'PANEER CHILLI MOMOS',   categoryId: 'cat_momos_veg', price: 140, isVeg: true, isActive: true, imageUrl: img_momos_chilli },
    { id: uid('itm'), name: 'PANEER FRY MOMOS',      categoryId: 'cat_momos_veg', price: 120, isVeg: true, isActive: true, imageUrl: img_momos_fried },
    { id: uid('itm'), name: 'PANEER GRAVY MOMOS',    categoryId: 'cat_momos_veg', price: 140, isVeg: true, isActive: true, imageUrl: img_momos_chilli },
    { id: uid('itm'), name: 'PANEER KURKURE MOMOS',  categoryId: 'cat_momos_veg', price: 180, isVeg: true, isActive: true, imageUrl: img_momos_fried },
    { id: uid('itm'), name: 'PANEER PERI PERI MOMOS', categoryId: 'cat_momos_veg', price: 160, isVeg: true, isActive: true, imageUrl: img_momos_fried },

    // ── Burgers ────────────────────────────────────────────────────────────────
    { id: uid('itm'), name: 'Veg Crispy',           categoryId: 'cat_burgers', price: 70,  isVeg: true,  isActive: true, imageUrl: img_veg_crispy_burger },
    { id: uid('itm'), name: 'Aloo Ticky',           categoryId: 'cat_burgers', price: 90,  isVeg: true,  isActive: true, imageUrl: img_aloo_tikki_burger },
    { id: uid('itm'), name: 'Paneer Ticky',         categoryId: 'cat_burgers', price: 110, isVeg: true,  isActive: true, imageUrl: img_paneer_burger },
    { id: uid('itm'), name: 'Chicken Ticky',        categoryId: 'cat_burgers', price: 110, isVeg: false, isActive: true, imageUrl: img_chicken_tikki_burger },
    { id: uid('itm'), name: 'Chicken Double Dekker', categoryId: 'cat_burgers', price: 199, isVeg: false, isActive: true, imageUrl: img_chicken_double_dekker },

    // ── Noodles ────────────────────────────────────────────────────────────────
    { id: uid('itm'), name: 'Veg Hakka Noodles',          categoryId: 'cat_noodles', price: 80,  isVeg: true,  isActive: true, imageUrl: img_veg_hakka_noodles },
    { id: uid('itm'), name: 'Veg Mushroom Noodles',        categoryId: 'cat_noodles', price: 90,  isVeg: true,  isActive: true, imageUrl: img_veg_mushroom_noodles },
    { id: uid('itm'), name: 'Veg Panner Noodles',          categoryId: 'cat_noodles', price: 110, isVeg: true,  isActive: true, imageUrl: img_veg_paneer_noodles },
    { id: uid('itm'), name: 'Veg Schezwan Noodles',        categoryId: 'cat_noodles', price: 80,  isVeg: true,  isActive: true, imageUrl: img_chicken_noodles },
    { id: uid('itm'), name: 'Veg Chilli Garlic Noodles',   categoryId: 'cat_noodles', price: 90,  isVeg: true,  isActive: true, imageUrl: img_veg_hakka_noodles },
    { id: uid('itm'), name: 'Veg Manchurian Noodles',      categoryId: 'cat_noodles', price: 80,  isVeg: true,  isActive: true, imageUrl: img_veg_mushroom_noodles },
    { id: uid('itm'), name: 'Egg Noodles',                 categoryId: 'cat_noodles', price: 80,  isVeg: false, isActive: true, imageUrl: img_egg_noodles },
    { id: uid('itm'), name: 'Chicken Hakka Noodles',       categoryId: 'cat_noodles', price: 90,  isVeg: false, isActive: true, imageUrl: img_chicken_noodles },
    { id: uid('itm'), name: 'Chicken Mushroom Noodles',    categoryId: 'cat_noodles', price: 90,  isVeg: false, isActive: true, imageUrl: img_veg_mushroom_noodles },
    { id: uid('itm'), name: 'Chicken schezwan Noodles',    categoryId: 'cat_noodles', price: 90,  isVeg: false, isActive: true, imageUrl: img_chicken_noodles },
    { id: uid('itm'), name: 'Prawn Noodles',               categoryId: 'cat_noodles', price: 190, isVeg: false, isActive: true, imageUrl: img_prawn_noodles },
    { id: uid('itm'), name: 'Chicken Chilli Garlic Noodles', categoryId: 'cat_noodles', price: 99, isVeg: false, isActive: true, imageUrl: img_chicken_noodles },
    { id: uid('itm'), name: 'Chicken Triple Noodles',      categoryId: 'cat_noodles', price: 110, isVeg: false, isActive: true, imageUrl: img_chicken_noodles },

    // ── Rice ───────────────────────────────────────────────────────────────────
    { id: uid('itm'), name: 'Egg Rice',                    categoryId: 'cat_rice', price: 80,  isVeg: false, isActive: true, imageUrl: img_egg_fried_rice },
    { id: uid('itm'), name: 'Chicken Fried Rice',          categoryId: 'cat_rice', price: 99,  isVeg: false, isActive: true, imageUrl: img_chicken_fried_rice },
    { id: uid('itm'), name: 'Chicken Schezwan Fried Rice', categoryId: 'cat_rice', price: 110, isVeg: false, isActive: true, imageUrl: img_chicken_fried_rice },
    { id: uid('itm'), name: 'Prawns Fried Rice',           categoryId: 'cat_rice', price: 190, isVeg: false, isActive: true, imageUrl: img_prawn_fried_rice },
    { id: uid('itm'), name: 'Chicken Mexican',             categoryId: 'cat_rice', price: 120, isVeg: false, isActive: true, imageUrl: img_chicken_fried_rice },
    { id: uid('itm'), name: 'Chicken Triple Rice',         categoryId: 'cat_rice', price: 120, isVeg: false, isActive: true, imageUrl: img_chicken_fried_rice },
    { id: uid('itm'), name: 'Veg Panner Fried Rice',       categoryId: 'cat_rice', price: 110, isVeg: true,  isActive: true, imageUrl: img_veg_paneer_fried_rice },
    { id: uid('itm'), name: 'Veg Mushroom Rice',           categoryId: 'cat_rice', price: 99,  isVeg: true,  isActive: true, imageUrl: img_veg_mushroom_rice },
    { id: uid('itm'), name: 'Veg Fried Rice',              categoryId: 'cat_rice', price: 80,  isVeg: true,  isActive: true, imageUrl: img_veg_fried_rice },
    { id: uid('itm'), name: 'Veg Chilli Garlic Rice',      categoryId: 'cat_rice', price: 90,  isVeg: true,  isActive: true, imageUrl: img_veg_fried_rice },
    { id: uid('itm'), name: 'Veg Manchurian Rice',         categoryId: 'cat_rice', price: 90,  isVeg: true,  isActive: true, imageUrl: img_veg_paneer_fried_rice },
    { id: uid('itm'), name: 'Veg Schezwan Rice',           categoryId: 'cat_rice', price: 90,  isVeg: true,  isActive: true, imageUrl: img_veg_fried_rice },
  ].map((item) => ({ ...item, dailyLimit: item.dailyLimit ?? 10, soldToday: 0, soldTodayDate: null }))

  const tables = Array.from({ length: 8 }).map((_, idx) => ({
    id: `tbl_${idx + 1}`,
    name: `Table ${idx + 1}`,
    status: 'available',
    activeOrderId: null,
  }))

  const now = new Date()
  const sampleBills = [
    {
      id: uid('bill'),
      billNo: 1,
      tableName: 'Table 1',
      type: 'Dine In',
      status: 'Fulfilled',
      customerName: 'Ramesh choudary',
      phone: '8712399235',
      paymentMode: 'GooglePay',
      amount: 99,
      discount: 0,
      tax: 0,
      createdAt: addMinutes(subDays(now, 6), 37).toISOString(),
    },
    {
      id: uid('bill'),
      billNo: 2,
      tableName: 'Table 1',
      type: 'Dine In',
      status: 'Fulfilled',
      customerName: 'Sandeep',
      phone: '7794015283',
      paymentMode: 'GooglePay',
      amount: 189,
      discount: 0,
      tax: 0,
      createdAt: addMinutes(subDays(now, 6), 112).toISOString(),
    },
    {
      id: uid('bill'),
      billNo: 3,
      tableName: 'Table 1',
      type: 'Dine In',
      status: 'Fulfilled',
      customerName: 'Walk-in',
      phone: '',
      paymentMode: 'Cash',
      amount: 189,
      discount: 0,
      tax: 0,
      createdAt: addMinutes(subDays(now, 6), 244).toISOString(),
    },
  ]

  return {
    meta: { createdAt: now.toISOString(), version: 1 },
    categories,
    items,
    tables,
    orders: [],
    bills: sampleBills,
    counters: { nextBillNo: 4, nextOrderNo: 1, nextKotNo: 1 },
  }
}
