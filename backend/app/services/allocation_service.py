from datetime import date, datetime, timezone
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.gift_card import GiftCard
from app.models.allocation import AllocationOrder, AllocationImportBatch
from app.schemas.allocation import AllocationOrderCreate, AllocationImportResult, AuditIn
from app.utils.barcode import parse_barcode


def _find_consecutive_block(cards: list[GiftCard], quantity: int) -> list[GiftCard] | None:
    """嘗試找到足夠數量的連續序號區間"""
    if len(cards) < quantity:
        return None
    for i in range(len(cards) - quantity + 1):
        block = cards[i:i + quantity]
        nums = [int(c.seq_digits) for c in block]
        if nums[-1] - nums[0] == quantity - 1:
            return block
    return None


async def import_orders(
    session: AsyncSession,
    orders_data: list[AllocationOrderCreate],
    filename: str | None = None,
) -> AllocationImportResult:
    import_batch = AllocationImportBatch(
        import_date=date.today(),
        order_type=orders_data[0].order_type if orders_data else "FP",
        filename=filename,
        row_count=len(orders_data),
    )
    session.add(import_batch)
    await session.flush()

    inserted = 0
    duplicates: list[dict] = []

    for od in orders_data:
        # Duplicate check: same date + address + recipient + phone
        existing = await session.execute(
            select(AllocationOrder).where(
                AllocationOrder.order_date == od.order_date,
                AllocationOrder.address == od.address,
                AllocationOrder.recipient == od.recipient,
                AllocationOrder.phone == od.phone,
            )
        )
        if existing.scalar_one_or_none():
            duplicates.append({"customer_name": od.customer_name, "address": od.address})
            continue

        order = AllocationOrder(
            **od.model_dump(),
            import_batch=import_batch.id,
        )
        session.add(order)
        inserted += 1

    await session.commit()
    return AllocationImportResult(inserted=inserted, duplicates=duplicates, import_batch_id=import_batch.id)


async def auto_allocate(
    session: AsyncSession,
    order_date: date,
    order_type: str | None = None,
) -> dict:
    """
    自動配號：依序號排序，優先連續區間，無法連續則填補最小號碼。
    """
    q = select(AllocationOrder).where(
        AllocationOrder.order_date == order_date,
        AllocationOrder.audit_status == "pending",
    )
    if order_type:
        q = q.where(AllocationOrder.order_type == order_type)
    q = q.order_by(AllocationOrder.sequence_no)

    result = await session.execute(q)
    orders = list(result.scalars().all())

    allocated_count = 0
    failed: list[dict] = []

    for order in orders:
        available = await session.execute(
            select(GiftCard)
            .where(
                GiftCard.denomination == order.denomination,
                GiftCard.status == "in_stock",
            )
            .order_by(GiftCard.seq_digits)
            .with_for_update(skip_locked=True)
            .limit(order.quantity * 5)
        )
        cards = list(available.scalars().all())

        if len(cards) < order.quantity:
            failed.append({"order_id": order.id, "reason": "庫存不足"})
            continue

        selected = _find_consecutive_block(cards, order.quantity) or cards[:order.quantity]

        for card in selected:
            card.status = "allocated"
            card.allocated_to = order.id

        order.start_barcode = selected[0].barcode
        order.end_barcode = selected[-1].barcode
        allocated_count += 1

    await session.commit()
    return {"allocated": allocated_count, "failed": failed}


async def audit_order(session: AsyncSession, data: AuditIn) -> AllocationOrder:
    order = await session.get(AllocationOrder, data.order_id)
    if not order:
        raise ValueError(f"訂單 {data.order_id} 不存在")
    if order.audit_status == "audited":
        raise ValueError("此訂單已完成稽核")

    # Validate start/end barcodes exist and belong to this order
    start = await session.execute(
        select(GiftCard).where(
            GiftCard.barcode == data.start_barcode,
            GiftCard.allocated_to == data.order_id,
        )
    )
    end = await session.execute(
        select(GiftCard).where(
            GiftCard.barcode == data.end_barcode,
            GiftCard.allocated_to == data.order_id,
        )
    )
    if not start.scalar_one_or_none() or not end.scalar_one_or_none():
        raise ValueError("起始/結束條碼不符合此訂單")

    # Deduct inventory: mark all allocated cards for this order as shipped
    allocated_cards = await session.execute(
        select(GiftCard).where(
            GiftCard.allocated_to == data.order_id,
            GiftCard.status == "allocated",
        )
    )
    for card in allocated_cards.scalars().all():
        card.status = "shipped"

    order.audit_status = "audited"
    order.audit_at = datetime.now(timezone.utc)
    order.start_barcode = data.start_barcode
    order.end_barcode = data.end_barcode
    if data.postal_tracking:
        order.postal_tracking = data.postal_tracking

    await session.commit()
    await session.refresh(order)
    return order


async def get_orders(
    session: AsyncSession,
    order_date: date | None = None,
    order_type: str | None = None,
    audit_status: str | None = None,
) -> list[AllocationOrder]:
    q = select(AllocationOrder)
    if order_date:
        q = q.where(AllocationOrder.order_date == order_date)
    if order_type:
        q = q.where(AllocationOrder.order_type == order_type)
    if audit_status:
        q = q.where(AllocationOrder.audit_status == audit_status)
    q = q.order_by(AllocationOrder.order_date.desc(), AllocationOrder.sequence_no)
    result = await session.execute(q)
    return list(result.scalars().all())
