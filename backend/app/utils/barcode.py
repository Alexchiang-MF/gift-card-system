"""
條碼解析規則（16位數字）：
  位置 1     → 忽略
  位置 2-5   → 面額代碼 (0050/0100/0200/0500/1000)
  位置 6-15  → 排序序號
  位置 16    → 忽略
"""

from dataclasses import dataclass

DENOM_MAP: dict[str, int] = {
    "0050": 50,
    "0100": 100,
    "0200": 200,
    "0500": 500,
    "1000": 1000,
}


@dataclass
class ParsedBarcode:
    raw: str
    denom_code: str    # positions 2-5 (indices 1-4)
    seq_digits: str    # positions 6-15 (indices 5-14)
    denomination: int


def parse_barcode(raw: str) -> ParsedBarcode:
    raw = raw.strip()
    if len(raw) != 16:
        raise ValueError(f"條碼必須為16位，目前為 {len(raw)} 位")
    if not raw.isdigit():
        raise ValueError("條碼必須全為數字")
    denom_code = raw[1:5]    # positions 2-5
    seq_digits = raw[5:15]   # positions 6-15
    denomination = DENOM_MAP.get(denom_code)
    if denomination is None:
        raise ValueError(f"無效面額代碼: {denom_code}（有效值：{list(DENOM_MAP.keys())}）")
    return ParsedBarcode(raw=raw, denom_code=denom_code, seq_digits=seq_digits, denomination=denomination)
