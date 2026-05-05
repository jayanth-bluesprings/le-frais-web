import { STORAGE_KEY, createSeedState } from './seed.js'

function isPlainObject(x) {
  return !!x && typeof x === 'object' && !Array.isArray(x)
}

export function loadState() {
  try {
    const seed = createSeedState()
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return seed
    const parsed = JSON.parse(raw)
    if (!isPlainObject(parsed)) return seed

    return {
      ...seed,
      ...parsed,
      // categories and items come from the backend on mount — always start from seed
      categories: seed.categories,
      items: seed.items,
      tables: Array.isArray(parsed.tables) ? parsed.tables : seed.tables,
      orders: Array.isArray(parsed.orders) ? parsed.orders : seed.orders,
      bills: Array.isArray(parsed.bills) ? parsed.bills : seed.bills,
      counters: isPlainObject(parsed.counters) ? { ...seed.counters, ...parsed.counters } : seed.counters,
      meta: isPlainObject(parsed.meta) ? { ...seed.meta, ...parsed.meta } : seed.meta,
    }
  } catch {
    return createSeedState()
  }
}

export function saveState(state) {
  // Exclude items and categories — they are owned by the backend and fetched on every mount
  const { items, categories, ...rest } = state
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rest))
}

export function resetState() {
  const seed = createSeedState()
  saveState(seed)
  return seed
}

