/**
 * 條碼解析規則（16位數字）
 * 位置 1     → 忽略
 * 位置 2-5   → 面額代碼
 * 位置 6-15  → 排序序號
 * 位置 16    → 忽略
 */

export interface ParsedBarcode {
  raw: string
  denomCode: string   // positions 2-5 (indices 1-4)
  seqDigits: string   // positions 6-15 (indices 5-14)
  denomination: number
}

const DENOM_MAP: Record<string, number> = {
  '0050': 50,
  '0100': 100,
  '0200': 200,
  '0500': 500,
  '1000': 1000,
}

export const DENOMINATIONS = [50, 100, 200, 500, 1000]

export function parseBarcode(raw: string): ParsedBarcode {
  const trimmed = raw.trim()
  if (trimmed.length !== 16) throw new Error(`條碼必須為16位，目前為 ${trimmed.length} 位`)
  if (!/^\d{16}$/.test(trimmed)) throw new Error('條碼必須全為數字')
  const denomCode = trimmed.slice(1, 5)
  const seqDigits = trimmed.slice(5, 15)
  const denomination = DENOM_MAP[denomCode]
  if (!denomination) throw new Error(`無效面額代碼: ${denomCode}`)
  return { raw: trimmed, denomCode, seqDigits, denomination }
}

export function isValidBarcode(raw: string): boolean {
  try { parseBarcode(raw); return true } catch { return false }
}

/**
 * 將條碼拆分為三段，供條碼第 12-15 位紅色標示
 * 全條碼 index 11-14 = seq_digits index 6-9
 */
export function splitBarcodeForHighlight(barcode: string) {
  return {
    prefix: barcode.slice(0, 11),
    highlight: barcode.slice(11, 15),
    suffix: barcode.slice(15),
  }
}

export function formatNumber(n: number): string {
  return n.toLocaleString('zh-TW')
}
