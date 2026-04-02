import api from './client'

export interface GiftCardOut {
  id: number
  barcode: string
  denomination: number
  denom_code: string
  seq_digits: string
  status: string
  received_date: string
  created_at: string
}

export interface BatchImportResult {
  inserted: number
  duplicates: { barcode: string; existing_date: string }[]
  invalid: { barcode: string; error: string }[]
}

export async function addBarcodes(
  barcodes: string[],
  receipt_date: string,
  operator?: string,
  forceDuplicates?: string[]
): Promise<BatchImportResult> {
  const params = forceDuplicates?.length
    ? { force_duplicates: forceDuplicates.join(',') }
    : {}
  const { data } = await api.post('/receipt/', { barcodes, receipt_date, operator }, { params })
  return data
}

export async function listReceipts(params: {
  start_date?: string
  end_date?: string
  denomination?: number
}): Promise<GiftCardOut[]> {
  const { data } = await api.get('/receipt/', { params })
  return data
}

export async function deleteCards(card_ids: number[]): Promise<{ deleted: number }> {
  const { data } = await api.delete('/receipt/', { data: card_ids })
  return data
}

export function getExportUrl(params: { start_date?: string; end_date?: string; denomination?: number }) {
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v != null) as [string, string][])
  return `/api/receipt/export?${q}`
}
