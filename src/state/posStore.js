import { create } from 'zustand'
import { loadState, saveState } from '../data/storage.js'
import { createOrder, updateOrderStatus } from '../data/api.js'

function roundMoney(n) {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100
}

function calcTotals(lines) {
  const subtotal = lines.reduce((s, l) => s + l.price * l.qty, 0)
  const discount = 0
  const tax = 0
  const total = subtotal - discount + tax
  return {
    subtotal: roundMoney(subtotal),
    discount: roundMoney(discount),
    tax: roundMoney(tax),
    total: roundMoney(total),
  }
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
  }
}

export const usePosStore = create((set, get) => ({
  ...loadState(),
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

    addItemToActiveOrder(itemId) {
      const state = get()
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
      if (order.lines.length === 0) return

      const kotNo = next.counters.nextKotNo
      next.counters.nextKotNo += 1
      order.kots.unshift({
        id: newId('kot'),
        kotNo,
        createdAt: new Date().toISOString(),
        status: 'sent',
        lines: order.lines.map((l) => ({ ...l })),
      })
      order.updatedAt = new Date().toISOString()
      
      // Sync to backend on KOT send
      const itemsPayload = order.lines.map((l) => ({
        itemId: l.itemId,
        name: l.name,
        price: l.price,
        quantity: l.qty,
        isVeg: true 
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
        items: itemsPayload
      }).catch(console.error)

      saveState(stripUi(next))
      set(next)
    },

    settleOrder(orderId, paymentMode = 'Cash', customerOverride = null) {
      const state = get()
      const next = cloneMutableState(state)
      const order = next.orders.find((o) => o.id === orderId)
      if (!order) return
      const totals = calcTotals(order.lines)
      const billNo = next.counters.nextBillNo
      next.counters.nextBillNo += 1

      next.bills.unshift({
        id: newId('bill'),
        billNo,
        tableName: order.tableName,
        type: order.type,
        status: 'Fulfilled',
        customerName: customerOverride?.name || order.customer?.name || 'Walk-in',
        phone: customerOverride?.phone || order.customer?.phone || '',
        paymentMode,
        amount: totals.total,
        discount: totals.discount,
        tax: totals.tax,
        createdAt: new Date().toISOString(),
      })

      order.status = 'billed'
      order.updatedAt = new Date().toISOString()
      const tIdx = next.tables.findIndex((t) => t.id === order.tableId)
      if (tIdx >= 0) {
        next.tables[tIdx] = {
          ...next.tables[tIdx],
          status: 'available',
          activeOrderId: null,
        }
      }
      
      // Sync to backend and mark as COMPLETED
      const itemsPayload = order.lines.map((l) => ({
        itemId: l.itemId,
        name: l.name,
        price: l.price,
        quantity: l.qty,
        isVeg: true 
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
        items: itemsPayload
      }).then(() => {
        updateOrderStatus(order.id, 'COMPLETED').catch(console.error)
      }).catch(console.error)

      saveState(stripUi(next))
      set(next)
    },

    toggleItemActive(itemId) {
      const state = get()
      const next = cloneMutableState(state)
      const idx = next.items.findIndex((i) => i.id === itemId)
      if (idx < 0) return
      next.items[idx].isActive = !next.items[idx].isActive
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
      } else {
        next.items.unshift({
          id: newId('itm'),
          name: partial?.name || 'New Item',
          categoryId: partial?.categoryId || 'cat_all',
          price: Number(partial?.price || 0),
          imageUrl: partial?.imageUrl || '',
          isVeg: Boolean(partial?.isVeg),
          isActive: partial?.isActive ?? true,
          createdAt: now,
          updatedAt: now,
        })
      }
      saveState(stripUi(next))
      set(next)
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

