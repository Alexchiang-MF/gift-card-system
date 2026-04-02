import api from './client'

export interface AllocationOrderOut {
  id: number
  order_date: string
  order_type: string
  sequence_no: number
  customer_name: string
  unified_id: string | null
  address: string | null
  recipient: string | null
  phone: string | null
  denomination: number
  quantity: number
  envelope_type: string | null
  audit_status: string
  audit_at: string | null
  postal_tracking: string | null
  start_barcode: string | null
  end_barcode: string | null
}

export async function listOrders(params: {
  order_date?: string
  order_type?: string
  audit_status?: string
}): Promise<AllocationOrderOut[]> {
  const { data } = await api.get('/allocation/', { params })
  return data
}

export async function importOrdersXlsx(file: File, orderType: string, orderDate?: string) {
  const form = new FormData()
  form.append('file', file)
  const params: Record<string, string> = { order_type: orderType }
  if (orderDate) params.order_date = orderDate
  const { data } = await api.post('/allocation/import', form, { params })
  return data
}

export async function autoAllocate(order_date: string, order_type?: string) {
  const { data } = await api.post('/allocation/auto-allocate', { order_date, order_type })
  return data
}

export async function auditOrder(payload: {
  order_id: number
  start_barcode: string
  end_barcode: string
  postal_tracking?: string
}): Promise<AllocationOrderOut> {
  const { data } = await api.post('/allocation/audit', payload)
  return data
}

export function getDailyReportUrl(report_date: string) {
  return `/api/allocation/export/daily-report?report_date=${report_date}`
}

export function getShippingLabelsUrl(order_date?: string) {
  return `/api/allocation/export/shipping-labels${order_date ? `?order_date=${order_date}` : ''}`
}

export function getOrderTemplateUrl() {
  return '/api/allocation/template/order'
}
