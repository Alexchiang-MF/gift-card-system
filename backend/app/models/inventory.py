from datetime import date, datetime
from sqlalchemy import String, Integer, Date, DateTime, func, UniqueConstraint, Text
from sqlalchemy.orm import Mapped, mapped_column
from app.database import Base


class InventorySnapshot(Base):
    __tablename__ = "inventory_snapshots"
    __table_args__ = (UniqueConstraint("snapshot_date", "denomination"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    snapshot_date: Mapped[date] = mapped_column(Date, nullable=False)
    denomination: Mapped[int] = mapped_column(Integer, nullable=False)
    opening_stock: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    inflow: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    outflow: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    closing_stock: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class StockWithdrawal(Base):
    __tablename__ = "stock_withdrawals"

    id: Mapped[int] = mapped_column(primary_key=True)
    withdrawal_date: Mapped[date] = mapped_column(Date, nullable=False)
    start_barcode: Mapped[str] = mapped_column(String(16), nullable=False)
    end_barcode: Mapped[str] = mapped_column(String(16), nullable=False)
    denomination: Mapped[int] = mapped_column(Integer, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    reason: Mapped[str | None] = mapped_column(Text)
    operator: Mapped[str | None] = mapped_column(String(100))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())


class InventoryThreshold(Base):
    __tablename__ = "inventory_thresholds"

    denomination: Mapped[int] = mapped_column(Integer, primary_key=True)
    warning_level: Mapped[int] = mapped_column(Integer, default=500, nullable=False)
    critical_level: Mapped[int] = mapped_column(Integer, default=100, nullable=False)
