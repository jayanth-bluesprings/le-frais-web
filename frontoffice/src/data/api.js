const API_BASE = import.meta.env.VITE_API_BASE ?? 'https://le-frais-backend.onrender.com/api'

export async function fetchOrders() {
  const response = await fetch(`${API_BASE}/orders`)
  if (!response.ok) {
    throw new Error('Failed to fetch orders')
  }
  const data = await response.json()
  return data.data || []
}

export async function fetchStats({ period, startDate, endDate } = {}) {
  const params = new URLSearchParams()
  if (period)    params.set('period', period)
  if (startDate) params.set('startDate', startDate)
  if (endDate)   params.set('endDate', endDate)

  const qs = params.toString()
  const response = await fetch(`${API_BASE}/orders/stats${qs ? `?${qs}` : ''}`)
  if (!response.ok) throw new Error('Failed to fetch stats')
  return response.json()
}

export async function createOrder(payload) {
  const response = await fetch(`${API_BASE}/orders`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!response.ok) {
    throw new Error('Failed to create order')
  }
  return response.json()
}

export async function fetchOrderStatus(orderId) {
  const response = await fetch(`${API_BASE}/orders/${orderId}/status`)
  if (!response.ok) throw new Error('Failed to fetch order status')
  return response.json()
}

export async function updateOrderStatus(orderId, status) {
  const response = await fetch(`${API_BASE}/orders/${orderId}/status`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
  if (!response.ok) {
    throw new Error('Failed to update order status')
  }
  return response.json()
}

export async function fetchPosMenu() {
  const response = await fetch(`${API_BASE}/pos/menu`)
  if (!response.ok) throw new Error('Failed to fetch POS menu')
  return response.json()
}

export async function posToggleItem(itemId) {
  const response = await fetch(`${API_BASE}/pos/items/${itemId}/toggle`, { method: 'PUT' })
  if (!response.ok) throw new Error('Failed to toggle item')
  return response.json()
}

export async function posCreateItem(partial) {
  const response = await fetch(`${API_BASE}/pos/items`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(partial),
  })
  if (!response.ok) throw new Error('Failed to create item')
  return response.json()
}

export async function posUpdateItem(itemId, partial) {
  const response = await fetch(`${API_BASE}/pos/items/${itemId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(partial),
  })
  if (!response.ok) throw new Error('Failed to update item')
  return response.json()
}
