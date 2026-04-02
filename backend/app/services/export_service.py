"""統一 XLSX 匯出工具"""
import io
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill, numbers
from openpyxl.utils import get_column_letter


HEADER_FILL = PatternFill(start_color="4F81BD", end_color="4F81BD", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True)
RED_FONT = Font(color="FF0000")
CENTER = Alignment(horizontal="center", vertical="center")
NUMBER_FMT = "#,##0"


class ExportBuilder:
    def __init__(self, sheet_title: str = "Sheet1"):
        self.wb = Workbook()
        self.ws = self.wb.active
        self.ws.title = sheet_title

    def add_header_row(self, columns: list[str]) -> None:
        for col_idx, col_name in enumerate(columns, start=1):
            cell = self.ws.cell(row=1, column=col_idx, value=col_name)
            cell.fill = HEADER_FILL
            cell.font = HEADER_FONT
            cell.alignment = CENTER
        self.ws.freeze_panes = "A2"

    def add_data_rows(
        self,
        rows: list[dict],
        col_order: list[str],
        number_cols: list[str] | None = None,
    ) -> None:
        number_set = set(number_cols or [])
        for row_idx, row in enumerate(rows, start=2):
            for col_idx, key in enumerate(col_order, start=1):
                val = row.get(key, "")
                cell = self.ws.cell(row=row_idx, column=col_idx, value=val)
                cell.alignment = CENTER
                if key in number_set and isinstance(val, (int, float)):
                    cell.number_format = NUMBER_FMT

    def set_column_widths(self, widths: list[int]) -> None:
        for i, w in enumerate(widths, start=1):
            self.ws.column_dimensions[get_column_letter(i)].width = w

    def to_bytes(self) -> bytes:
        buf = io.BytesIO()
        self.wb.save(buf)
        return buf.getvalue()


def build_receipt_export(cards: list[dict], denomination: int | None = None) -> bytes:
    title = f"入庫報表{'_面額' + str(denomination) if denomination else '_全部'}"
    builder = ExportBuilder(title)
    cols = ["條碼", "面額", "面額代碼", "序號", "狀態", "入庫日期"]
    col_keys = ["barcode", "denomination", "denom_code", "seq_digits", "status", "received_date"]
    builder.add_header_row(cols)
    builder.add_data_rows(cards, col_keys, number_cols=["denomination"])
    builder.set_column_widths([20, 10, 12, 14, 12, 14])
    return builder.to_bytes()


def build_daily_report_export(orders: list[dict]) -> bytes:
    builder = ExportBuilder("每日報表")
    cols = ["序號", "客戶名稱", "統編", "地址", "收件人", "電話", "面額", "數量", "郵遞區號", "起始序號", "結束序號"]
    col_keys = ["sequence_no", "customer_name", "unified_id", "address", "recipient", "phone",
                "denomination", "quantity", "postal_code", "start_barcode", "end_barcode"]
    builder.add_header_row(cols)
    builder.add_data_rows(orders, col_keys, number_cols=["denomination", "quantity"])
    builder.set_column_widths([8, 20, 12, 30, 15, 15, 10, 8, 12, 20, 20])
    return builder.to_bytes()


def build_shipping_labels_export(orders: list[dict]) -> bytes:
    builder = ExportBuilder("出貨標籤")
    cols = ["序號", "客戶名稱", "統編/客戶代號", "地址", "收件人", "電話"]
    col_keys = ["sequence_no", "customer_name", "unified_id", "address", "recipient", "phone"]
    builder.add_header_row(cols)
    builder.add_data_rows(orders, col_keys)
    builder.set_column_widths([8, 20, 15, 30, 15, 15])
    return builder.to_bytes()


def build_postal_report_export(rows: list[dict]) -> bytes:
    builder = ExportBuilder("郵局寄件報表")
    cols = ["序號", "郵遞區號", "編碼", "姓名", "寄件地址", "重量(g)", "郵資"]
    col_keys = ["sequence_no", "postal_code", "encoding", "name", "sender_address", "weight", "postage"]
    builder.add_header_row(cols)
    builder.add_data_rows(rows, col_keys, number_cols=["weight", "postage"])
    builder.set_column_widths([8, 10, 8, 15, 30, 10, 10])
    return builder.to_bytes()
