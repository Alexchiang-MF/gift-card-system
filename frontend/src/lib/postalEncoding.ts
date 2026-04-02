/** 編碼 = 郵遞區號[0] + [1] + [4] + [5]（0-indexed） */
export function computePostalEncoding(postalCode: string): string {
  if (postalCode.length < 6) return ''
  return postalCode[0] + postalCode[1] + postalCode[4] + postalCode[5]
}
