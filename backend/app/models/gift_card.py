from datetime import date, datetime
from sqlalchemy import String, Integer, Date, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class DenominationCode(Base):
    __tablename__ = "denomination_codes"

    denom_code: Mapped[str] = mapped_column(String(4), primary_key=True)
    denomination: Mapped[int] = mapped_column(Integer, unique=True, nullable=False)


class ReceiptBatch(Base):
    __tablename__ = "receipt_batches"

    id: Mapped[int] = mapped_column(primary_key=True)
    receipt_date: Mapped[date] = mapped_column(Date, nullable=False)
    operator: Mapped[str | None] = mapped_column(String(100))
    notes: Mapped[str | None] = mapped_column(String(500))
    source: Mapped[str] = mapped_column(String(20), default="manual")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    gift_cards: Mapped[list["GiftCard"]] = relationship(back_populates="batch")


class GiftCard(Base):
    __tablename__ = "gift_cards"

    id: Mapped[int] = mapped_column(primary_key=True)
    barcode: Mapped[str] = mapped_column(String(16), unique=True, nullable=False, index=True)
    denomination: Mapped[int] = mapped_column(Integer, nullable=False, index=True)
    denom_code: Mapped[str] = mapped_column(String(4), nullable=False)
    seq_digits: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    status: Mapped[str] = mapped_column(String(20), default="in_stock", nullable=False, index=True)
    received_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    received_batch: Mapped[int | None] = mapped_column(ForeignKey("receipt_batches.id"))
    allocated_to: Mapped[int | None] = mapped_column(ForeignKey("allocation_orders.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    batch: Mapped["ReceiptBatch | None"] = relationship(back_populates="gift_cards")
