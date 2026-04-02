"""郵局寄件報表編碼公式：郵遞區號[1,2] + 郵遞區號[5,6]（1-indexed）"""


def compute_postal_encoding(postal_code: str) -> str:
    """
    編碼 = 郵遞區號第1,2碼 + 第5,6碼
    例如：106404 → 10 + 04 = 1004
    """
    if len(postal_code) < 6:
        return ""
    return postal_code[0] + postal_code[1] + postal_code[4] + postal_code[5]
