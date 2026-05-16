import { create } from 'zustand'
import { loadState, saveState } from '../data/storage.js'
import { createOrder, updateOrderStatus, posToggleItem, posCreateItem, posUpdateItem } from '../data/api.js'

function roundMoney(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100
}

const GST_RATE = 0.05

function calcTotals(lines, discountAmt = 0) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)
  const discount = roundMoney(Math.min(Math.max(Number(discountAmt) || 0, 0), subtotal))
  const taxable  = subtotal - discount
  const tax      = roundMoney(Math.round(taxable * GST_RATE))
  const total    = roundMoney(taxable + tax)
  return { subtotal: roundMoney(subtotal), discount, tax, total }
}

function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

function newId(prefix) {
  if (prefix === 'ord') {
    if (typeof self !== 'undefined' && self.crypto && self.crypto.randomUUID) {
      return self.crypto.randomUUID();
    }
    return generateUUID();
  }
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
}

function createOrderForTable(tableId, tableName, counters) {
  const orderNo = counters.nextOrderNo
  counters.nextOrderNo += 1
  return {
    id: newId('ord'),
    orderNo,
    tableId,
    tableName,
    status: 'running', // running | billed | cancelled
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lines: [],
    kots: [],
    customer: { name: '', phone: '' },
    type: 'Dine In',
    kdsSentAt: null,
    backendStatus: null,
    sentLineQtys: {},
  }
}

// Reset soldToday for any items whose date is stale (new day has started)
function resetStaleDailyCounts(state) {
  const today = new Date().toISOString().slice(0, 10)
  const needsReset = state.items.some(
    (i) => i.dailyLimit && i.soldTodayDate && i.soldTodayDate !== today
  )
  if (!needsReset) return state
  return {
    ...state,
    items: state.items.map((i) => {
      if (!i.dailyLimit || !i.soldTodayDate || i.soldTodayDate === today) return i
      return { ...i, soldToday: 0, soldTodayDate: today, isActive: true }
    }),
  }
}

const _initial = resetStaleDailyCounts(loadState())

export const usePosStore = create((set, get) => ({
  ..._initial,
  walkInOrders: _initial.walkInOrders || {},
  ui: {
    posView: 'tables', // 'tables' | 'menu'
    orderMode: 'Dine-In', // 'Dine-In' | 'PickUp' | 'Delivery' | 'Quick Bill'
    activeTableId: 'tbl_1',
    activeCategoryId: 'cat_all',
    search: '',
  },

  actions: {
    resetAll() {
      const next = loadState()
      set({ ...next })
    },

    setMenuFromBackend(categories, items) {
      set((s) => {
        const catExists = categories.some((c) => c.id === s.ui.activeCategoryId)
        return {
          ...s,
          categories,
          items,
          ui: { ...s.ui, activeCategoryId: catExists ? s.ui.activeCategoryId : 'cat_all' },
        }
      })
    },

    setActiveTable(tableId) {
      set((s) => ({ ui: { ...s.ui, activeTableId: tableId } }))
    },

    setPosView(view) {
      set((s) => ({ ui: { ...s.ui, posView: view } }))
    },

    setOrderMode(mode) {
      set((s) => ({ ui: { ...s.ui, orderMode: mode } }))
    },

    setActiveCategory(categoryId) {
      set((s) => ({ ui: { ...s.ui, activeCategoryId: categoryId } }))
    },

    setSearch(search) {
      set((s) => ({ ui: { ...s.ui, search } }))
    },

    ensureRunningOrder(tableId) {
      const state = get()
      const table = state.tables.find((t) => t.id === tableId)
      if (!table) return null
      if (table.activeOrderId) return table.activeOrderId

      const mutable = structuredClone({
        categories: state.categories,
        items: state.items,
        tables: state.tables,
        orders: state.orders,
        bills: state.bills,
        counters: state.counters,
        meta: state.meta,
      })

      const order = createOrderForTable(tableId, table.name, mutable.counters)
      mutable.orders.unshift(order)
      const tIdx = mutable.tables.findIndex((t) => t.id === tableId)
      mutable.tables[tIdx] = {
        ...mutable.tables[tIdx],
        status: 'running',
        activeOrderId: order.id,
      }
      saveState({ ...state, ...mutable })
      set({ ...state, ...mutable })
      return order.id
    },

    ensureWalkInOrder(mode) {
      const state = get()
      const existingId = state.walkInOrders?.[mode]
      if (existingId) {
        const existing = state.orders.find((o) => o.id === existingId && o.status === 'running')
        if (existing) return existingId
      }

      const next = cloneMutableState(state)
      const orderNo = next.counters.nextOrderNo
      next.counters.nextOrderNo += 1

      const order = {
        id: newId('ord'),
        orderNo,
        tableId: null,
        tableName: null,
        status: 'running',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lines: [],
        kots: [],
        customer: { name: '', phone: '' },
        type: mode,
        kdsSentAt: null,
        backendStatus: null,
        sentLineQtys: {},
      }

      next.orders.unshift(order)
      next.walkInOrders = { ...(next.walkInOrders || {}), [mode]: order.id }
      saveState(stripUi(next))
      set(next)
      return order.id
    },

    addItemToActiveOrder(itemId) {
      const state = get()
      const mode = state.ui.orderMode

      if (mode !== 'Dine-In') {
        // Route to the walk-in order slot for this mode
        let orderId = state.walkInOrders?.[mode]
        if (!orderId || !state.orders.find((o) => o.id === orderId && o.status === 'running')) {
          orderId = get().actions.ensureWalkInOrder(mode)
        }
        if (!orderId) return
        const freshState = get()
        const item = freshState.items.find((i) => i.id === itemId)
        if (!item || !item.isActive) return
        const next = cloneMutableState(freshState)
        const order = next.orders.find((o) => o.id === orderId)
        if (!order) return
        const line = order.lines.find((l) => l.itemId === itemId)
        if (line) line.qty += 1
        else order.lines.push({ id: newId('line'), itemId, name: item.name, price: item.price, qty: 1, notes: '' })
        order.updatedAt = new Date().toISOString()
        saveState(stripUi(next))
        set(next)
        return
      }

      // Dine-In: use the active table's order
      const fallbackTableId = state.tables[0]?.id || null
      const tableId = state.ui.activeTableId || fallbackTableId
      const table = state.tables.find((t) => t.id === tableId)
      if (!table) return

      const orderId = table.activeOrderId || state.actions.ensureRunningOrder(tableId)
      if (!orderId) return
      const freshState = get()
      const item = freshState.items.find((i) => i.id === itemId)
      if (!item || !item.isActive) return

      const next = cloneMutableState(freshState)
      if (!next.ui.activeTableId && tableId) {
        next.ui.activeTableId = tableId
      }
      const order = next.orders.find((o) => o.id === orderId)
      if (!order) return
      const line = order.lines.find((l) => l.itemId === itemId)
      if (line) line.qty += 1
      else
        order.lines.push({
          id: newId('line'),
          itemId,
          name: item.name,
          price: item.price,
          qty: 1,
          notes: '',
        })
      order.updatedAt = new Date().toISOString()
      saveState(stripUi(next))
      set(next)
    },

    setLineQty(orderId, lineId, qty) {
      const nextQty = Math.max(0, Number(qty || 0))
      const state = get()
      const next = cloneMutableState(state)
      const order = next.orders.find((o) => o.id === orderId)
      if (!order) return
      const idx = order.lines.findIndex((l) => l.id === lineId)
      if (idx < 0) return
      if (nextQty === 0) order.lines.splice(idx, 1)
      else order.lines[idx].qty = nextQty
      order.updatedAt = new Date().toISOString()
      saveState(stripUi(next))
      set(next)
    },

    sendKot(orderId) {
      const state = get()
      const next = cloneMutableState(state)
      const order = next.orders.find((o) => o.id === orderId)
      if (!order) return

      // Only send lines with quantities not yet sent to kitchen
      const sentQtys = order.sentLineQtys ?? {}
      const unsentLines = order.lines
        .map((l) => ({ ...l, qty: l.qty - (sentQtys[l.id] ?? 0) }))
        .filter((l) => l.qty > 0)
      if (unsentLines.length === 0) return

      const kotNo = next.counters.nextKotNo
      next.counters.nextKotNo += 1
      order.kots.unshift({
        id: newId('kot'),
        kotNo,
        createdAt: new Date().toISOString(),
        status: 'sent',
        lines: unsentLines.map((l) => ({ ...l })),
      })

      // Mark all current lines as fully sent
      const newSentQtys = { ...sentQtys }
      order.lines.forEach((l) => { newSentQtys[l.id] = l.qty })
      order.sentLineQtys = newSentQtys
      order.kdsSentAt = order.kdsSentAt || new Date().toISOString()
      order.backendStatus = order.backendStatus || 'PLACED'
      order.updatedAt = new Date().toISOString()

      // ── Daily limit tracking ──────────────────────────────────────────────
      const today = new Date().toISOString().slice(0, 10)
      unsentLines.forEach((line) => {
        const itemIdx = next.items.findIndex((i) => i.id === line.itemId)
        if (itemIdx < 0) return
        const item = next.items[itemIdx]
        if (!item.dailyLimit) return  // no limit set

        // Reset counter if it's a new day
        const previousSold = item.soldTodayDate === today ? (item.soldToday || 0) : 0
        const newSold = previousSold + line.qty
        const limitReached = newSold >= item.dailyLimit

        next.items[itemIdx] = {
          ...item,
          soldToday:     newSold,
          soldTodayDate: today,
          isActive:      limitReached ? false : item.isActive,
        }
      })
      // ─────────────────────────────────────────────────────────────────────

      // Sync to backend on KOT send
      const itemsPayload = order.lines.map((l) => ({
        itemId: l.itemId,
        name: l.name,
        price: l.price,
        quantity: l.qty,
        isVeg: true,
      }))

      const tableNumStr = order.tableName ? order.tableName.replace(/\D/g, '') : ''
      const tableNumberInt = tableNumStr ? parseInt(tableNumStr, 10) : null

      createOrder({
        orderId: order.id,
        orderType: order.type,
        tableName: order.tableName || null,
        tableNumber: tableNumberInt,
        customerName: order.customer?.name,
        phone: order.customer?.phone,
        items: itemsPayload,
      }).then((data) => {
        const orderNumber = data?.orderNumber
        if (!orderNumber) return
        set((s) => {
          const fresh = cloneMutableState(s)
          const o = fresh.orders.find((x) => x.id === order.id)
          if (o) { o.orderNumber = orderNumber; saveState(stripUi(fresh)) }
          return fresh
        })
      }).catch(console.error)

      saveState(stripUi(next))
      set(next)
    },

    setOrderBackendStatus(orderId, status) {
      const state = get()
      const next = cloneMutableState(state)
      const order = next.orders.find((o) => o.id === orderId)
      if (!order) return
      order.backendStatus = status
      order.updatedAt = new Date().toISOString()
      saveState(stripUi(next))
      set(next)
    },

    settleOrder(orderId, paymentMode = 'Cash', customerOverride = null, discountAmt = 0) {
      const state = get()
      const next = cloneMutableState(state)
      const order = next.orders.find((o) => o.id === orderId)
      if (!order) return
      const totals = calcTotals(order.lines, discountAmt)
      const billNo = next.counters.nextBillNo
      next.counters.nextBillNo += 1

      const resolvedName  = customerOverride?.name  || order.customer?.name  || 'Walk-in'
      const resolvedPhone = customerOverride?.phone || order.customer?.phone || ''

      // Auto-create local KOT if items were never sent to kitchen
      if (!order.kdsSentAt && order.lines.length > 0) {
        const kotNo = next.counters.nextKotNo
        next.counters.nextKotNo += 1
        const now   = new Date().toISOString()
        const today = now.slice(0, 10)

        order.kots.unshift({
          id: newId('kot'), kotNo, createdAt: now, status: 'sent',
          lines: order.lines.map((l) => ({ ...l })),
        })
        const newSentQtys = {}
        order.lines.forEach((l) => { newSentQtys[l.id] = l.qty })
        order.sentLineQtys = newSentQtys
        order.kdsSentAt    = now

        // Daily limit tracking for auto-KOT items
        order.lines.forEach((line) => {
          const itemIdx = next.items.findIndex((i) => i.id === line.itemId)
          if (itemIdx < 0) return
          const item = next.items[itemIdx]
          if (!item.dailyLimit) return
          const prevSold = item.soldTodayDate === today ? (item.soldToday || 0) : 0
          const newSold  = prevSold + line.qty
          next.items[itemIdx] = {
            ...item,
            soldToday:     newSold,
            soldTodayDate: today,
            isActive:      newSold >= item.dailyLimit ? false : item.isActive,
          }
        })
      }

      next.bills.unshift({
        id: newId('bill'),
        billNo,
        tableName:    order.tableName,
        type:         order.type,
        status:       'Fulfilled',
        customerName: resolvedName,
        phone:        resolvedPhone,
        paymentMode,
        subtotal:     totals.subtotal,
        discount:     totals.discount,
        tax:          totals.tax,
        amount:       totals.total,
        lines:        order.lines.map((l) => ({ name: l.name, qty: l.qty, price: l.price, notes: l.notes || '' })),
        handedOver:   order.type === 'Quick Bill',
        orderId:      order.id,
        createdAt:    new Date().toISOString(),
      })

      // Capture kitchen state BEFORE mutating the order object
      // kitchenAlreadyDone is true only when the kitchen explicitly confirmed READY/COMPLETED
      // via the KDS flow (not via the auto-KOT fallback above).
      const kitchenAlreadyDone = order.kdsSentAt && order.backendStatus !== null && ['READY', 'COMPLETED'].includes(order.backendStatus)

      order.status = 'billed'
      order.backendStatus = 'COMPLETED'
      order.updatedAt = new Date().toISOString()

      // Clear the table slot for dine-in orders
      const tIdx = next.tables.findIndex((t) => t.id === order.tableId)
      if (tIdx >= 0) {
        next.tables[tIdx] = {
          ...next.tables[tIdx],
          status: 'available',
          activeOrderId: null,
        }
      }

      // Clear the walk-in slot for non-table orders
      const walkInEntry = Object.entries(next.walkInOrders || {}).find(([, id]) => id === orderId)
      if (walkInEntry) {
        next.walkInOrders = { ...next.walkInOrders, [walkInEntry[0]]: null }
      }

      // Sync to backend.
      // When kitchen has already confirmed READY/COMPLETED: upsert order + signal COMPLETED.
      // When kitchen hasn't processed yet (direct settle or prepaid): send as PLACED so the
      // KDS picks it up — the kitchen will drive it through to COMPLETED and it appears in history.
      const itemsPayload = order.lines.map((l) => ({
        itemId: l.itemId,
        name: l.name,
        price: l.price,
        quantity: l.qty,
        isVeg: true,
      }))

      const tableNumStr = order.tableName ? order.tableName.replace(/\D/g, '') : ''
      const tableNumberInt = tableNumStr ? parseInt(tableNumStr, 10) : null

      const capturedOrderId = order.id
      createOrder({
        orderId: capturedOrderId,
        orderType: order.type,
        tableName: order.tableName || null,
        tableNumber: tableNumberInt,
        customerName: resolvedName,
        phone: resolvedPhone,
        items: itemsPayload,
        paymentMethod: paymentMode.toUpperCase(),
      }).then((data) => {
        if (kitchenAlreadyDone) updateOrderStatus(capturedOrderId, 'COMPLETED').catch(console.error)
        const orderNumber = data?.orderNumber
        if (!orderNumber) return
        // Patch the bill with the backend-assigned order number so the display
        // shows the same number as the mobile app and backoffice.
        set((s) => {
          const fresh = cloneMutableState(s)
          const bill = fresh.bills.find((b) => b.orderId === capturedOrderId)
          if (bill) { bill.orderNumber = orderNumber; saveState(stripUi(fresh)) }
          return fresh
        })
      }).catch(() => {
        if (kitchenAlreadyDone) updateOrderStatus(capturedOrderId, 'COMPLETED').catch(console.error)
      })

      saveState(stripUi(next))
      set(next)
    },

    toggleItemActive(itemId) {
      const state = get()
      const next = cloneMutableState(state)
      const idx = next.items.findIndex((i) => i.id === itemId)
      if (idx < 0) return
      const item = next.items[idx]
      const wasReached = item.dailyLimit && (item.soldToday || 0) >= item.dailyLimit
      next.items[idx] = {
        ...item,
        isActive:      !item.isActive,
        soldToday:     wasReached && !item.isActive ? 0 : item.soldToday,
        soldTodayDate: wasReached && !item.isActive ? null : item.soldTodayDate,
      }
      saveState(stripUi(next))
      set(next)
      posToggleItem(itemId).catch(() => {})
    },

    updateLineNote(orderId, lineId, note) {
      const state = get()
      const next  = cloneMutableState(state)
      const order = next.orders.find((o) => o.id === orderId)
      if (!order) return
      const line  = order.lines.find((l) => l.id === lineId)
      if (!line) return
      line.notes      = note
      order.updatedAt = new Date().toISOString()
      saveState(stripUi(next))
      set(next)
    },

    markHandedOver(billId) {
      const state = get()
      const next  = cloneMutableState(state)
      const idx   = next.bills.findIndex((b) => b.id === billId)
      if (idx < 0) return
      const bill = next.bills[idx]
      next.bills[idx] = { ...bill, handedOver: true }
      saveState(stripUi(next))
      set(next)
      if (bill.orderId) updateOrderStatus(bill.orderId, 'COMPLETED').catch(console.error)
    },

    resetDailyLimits() {
      const state = get()
      const next = cloneMutableState(state)
      next.items = next.items.map((i) => ({
        ...i,
        soldToday:     0,
        soldTodayDate: null,
        isActive:      i.dailyLimit ? true : i.isActive,
      }))
      saveState(stripUi(next))
      set(next)
    },

    upsertItem(partial) {
      const state = get()
      const next = cloneMutableState(state)
      const itemId = partial?.id
      const now = new Date().toISOString()

      if (itemId) {
        const idx = next.items.findIndex((i) => i.id === itemId)
        if (idx < 0) return
        next.items[idx] = { ...next.items[idx], ...partial, updatedAt: now }
        saveState(stripUi(next))
        set(next)
        const updated = next.items[idx]
        posUpdateItem(itemId, {
          name: updated.name, categoryId: updated.categoryId, price: updated.price,
          imageUrl: updated.imageUrl, isVeg: updated.isVeg, isActive: updated.isActive,
          dailyLimit: updated.dailyLimit,
        }).catch(() => {})
      } else {
        const newItemId = (typeof self !== 'undefined' && self.crypto?.randomUUID?.())
          ? self.crypto.randomUUID()
          : generateUUID()
        const newItem = {
          id:            newItemId,
          name:          partial?.name || 'New Item',
          categoryId:    partial?.categoryId || null,
          price:         Number(partial?.price || 0),
          imageUrl:      partial?.imageUrl || '',
          isVeg:         Boolean(partial?.isVeg),
          isActive:      partial?.isActive ?? true,
          dailyLimit:    partial?.dailyLimit || null,
          soldToday:     0,
          soldTodayDate: null,
          createdAt:     now,
          updatedAt:     now,
        }
        next.items.unshift(newItem)
        saveState(stripUi(next))
        set(next)
        posCreateItem({
          id: newItemId, name: newItem.name, categoryId: newItem.categoryId,
          price: newItem.price, imageUrl: newItem.imageUrl, isVeg: newItem.isVeg,
          isActive: newItem.isActive, dailyLimit: newItem.dailyLimit,
        }).catch(() => {})
      }
    },
  },
}))

function stripUi(state) {
  const { ui, actions, ...persistable } = state
  return persistable
}

function cloneMutableState(state) {
  return {
    ...structuredClone(stripUi(state)),
    ui: structuredClone(state.ui),
  }
}
