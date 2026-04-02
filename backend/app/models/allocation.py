from datetime import date, datetime
from sqlalchemy import String, Integer, Date, DateTime, ForeignKey, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class AllocationImportBatch(Base):
    __tablename__ = "allocation_import_batches"

    id: Mapped[int] = mapped_column(primary_key=True)
    import_date: Mapped[date] = mapped_column(Date, nullable=False)
    order_type: Mapped[str] = mapped_column(String(20), nullable=False)
    filename: Mapped[str | None] = mapped_column(String(500))
    row_count: Mapped[int | None] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    orders: Mapped[list["AllocationOrder"]] = relationship(back_populates="import_batch_rel")


class AllocationOrder(Base):
    __tablename__ = "allocation_orders"

    id: Mapped[int] = mapped_column(primary_key=True)
    order_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    order_type: Mapped[str] = mapped_column(String(20), nullable=False)
    sequence_no: Mapped[int] = mapped_column(Integer, nullable=False)
    customer_name: Mapped[str] = mapped_column(String(200), nullable=False)
    unified_id: Mapped[str | None] = mapped_column(String(20))
    address: Mapped[str | None] = mapped_column(String(500))
    recipient: Mapped[str | None] = mapped_column(String(200))
    phone: Mapped[str | None] = mapped_column(String(50))
    denomination: Mapped[int] = mapped_column(Integer, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False)
    envelope_type: Mapped[str | None] = mapped_column(String(50))
    import_batch: Mapped[int | None] = mapped_column(ForeignKey("allocation_import_batches.id"))
    audit_status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    audit_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    postal_tracking: Mapped[str | None] = mapped_column(String(100))
    start_barcode: Mapped[str | None] = mapped_column(String(16))
    end_barcode: Mapped[str | None] = mapped_column(String(16))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())

    import_batch_rel: Mapped["AllocationImportBatch | None"] = relationship(back_populates="orders")
