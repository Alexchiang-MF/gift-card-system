"""計算序號連續/非連續區間，用於 Tab 3 庫存報表"""


def compute_ranges(seq_digits_list: list[str]) -> list[dict]:
    """
    傳入 seq_digits（10位字串）列表，回傳連續區間群組。
    每個群組包含：start, end, count, consecutive（是否單一連續段）。
    """
    if not seq_digits_list:
        return []

    nums = sorted(int(s) for s in seq_digits_list)
    ranges = []
    start = prev = nums[0]

    for n in nums[1:]:
        if n == prev + 1:
            prev = n
        else:
            ranges.append({
                "start": str(start).zfill(10),
                "end": str(prev).zfill(10),
                "count": prev - start + 1,
                "consecutive": (prev - start + 1) == (prev - start + 1),
            })
            start = prev = n

    ranges.append({
        "start": str(start).zfill(10),
        "end": str(prev).zfill(10),
        "count": prev - start + 1,
        "consecutive": True,
    })

    return ranges


def highlight_positions_12_15(barcode: str) -> dict:
    """
    將條碼拆分為三段，位置 12-15（index 11-14）以紅色標示。
    回傳 {"prefix": str, "highlight": str, "suffix": str}
    """
    if len(barcode) != 16:
        return {"prefix": barcode, "highlight": "", "suffix": ""}
    return {
        "prefix": barcode[:11],
        "highlight": barcode[11:15],
        "suffix": barcode[15:],
    }
