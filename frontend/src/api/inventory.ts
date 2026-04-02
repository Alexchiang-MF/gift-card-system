import api from './client'

export interface InventorySnapshotOut {
  snapshot_date: string
  denomination: number
  opening_stock: number
  inflow: number
  outflow: number
  closing_stock: number
}

export interface StockSummaryOut {
  denomination: number
  total: number
  status: 'ok' | 'warning' | 'critical'
}

export interface SequenceRangeOut {
  denomination: number
  ranges: { start: string; end: string; count: number }[]
  total_in_stock: number
}

export async function getMonthlySnapshots(year: number, month: number): Promise<InventorySnapshotOut[]> {
  const { data } = await api.get('/inventory/snapshots', { params: { year, month } })
  return data
}

export async function getStockSummary(): Promise<StockSummaryOut[]> {
  const { data } = await api.get('/inventory/summary')
  return data
}

export async function getSequenceRanges(denomination: number): Promise<SequenceRangeOut> {
  const { data } = await api.get(`/inventory/ranges/${denomination}`)
  return data
}

export async function withdraw(payload: {
  withdrawal_date: string
  start_barcode: string
  end_barcode: string
  reason?: string
  operator?: string
}) {
  const { data } = await api.post('/inventory/withdraw', payload)
  return data
}

export async function updateThreshold(payload: {
  denomination: number
  warning_level: number
  critical_level: number
}) {
  const { data } = await api.put('/inventory/threshold', payload)
  return data
}
