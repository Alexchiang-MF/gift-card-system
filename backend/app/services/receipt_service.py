from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from app.models.gift_card import GiftCard, ReceiptBatch
from app.utils.barcode import parse_barcode
from app.schemas.receipt import BatchImportResult, DuplicateDetail, InvalidDetail


async def add_barcodes(
    session: AsyncSession,
    barcodes: list[str],
    receipt_date: date,
    operator: str | None = None,
    notes: str | None = None,
    source: str = "manual",
    force_insert_duplicates: list[str] | None = None,
) -> BatchImportResult:
    force_set = set(force_insert_duplicates or [])

    # Create batch
    batch = ReceiptBatch(
        receipt_date=receipt_date,
        operator=operator,
        notes=notes,
        source=source,
    )
    session.add(batch)
    await session.flush()  # get batch.id

    inserted = 0
    duplicates: list[DuplicateDetail] = []
    invalid: list[InvalidDetail] = []

    # Check existing barcodes in DB
    existing = await session.execute(
        select(GiftCard.barcode, GiftCard.received_date).where(
            GiftCard.barcode.in_(barcodes)
        )
    )
    existing_map = {row.barcode: row.received_date for row in existing}

    seen_in_batch: set[str] = set()

    for raw in barcodes:
        try:
            parsed = parse_barcode(raw)
        except ValueError as e:
            invalid.append(InvalidDetail(barcode=raw, error=str(e)))
            continue

        barcode = parsed.raw

        # Duplicate within batch
        if barcode in seen_in_batch:
            duplicates.append(DuplicateDetail(barcode=barcode, existing_date=receipt_date))
            continue
        seen_in_batch.add(barcode)

        # Duplicate in DB
        if barcode in existing_map and barcode not in force_set:
            duplicates.append(DuplicateDetail(barcode=barcode, existing_date=existing_map[barcode]))
            continue

        card = GiftCard(
            barcode=barcode,
            denomination=parsed.denomination,
            denom_code=parsed.denom_code,
            seq_digits=parsed.seq_digits,
            status="in_stock",
            received_date=receipt_date,
            received_batch=batch.id,
        )
        session.add(card)
        inserted += 1

    await session.commit()
    return BatchImportResult(inserted=inserted, duplicates=duplicates, invalid=invalid)


async def get_receipts(
    session: AsyncSession,
    start_date: date | None = None,
    end_date: date | None = None,
    denomination: int | None = None,
) -> list[GiftCard]:
    q = select(GiftCard)
    if start_date:
        q = q.where(GiftCard.received_date >= start_date)
    if end_date:
        q = q.where(GiftCard.received_date <= end_date)
    if denomination:
        q = q.where(GiftCard.denomination == denomination)
    q = q.order_by(GiftCard.received_date.desc(), GiftCard.barcode)
    result = await session.execute(q)
    return list(result.scalars().all())


async def delete_cards(session: AsyncSession, card_ids: list[int]) -> int:
    cards = await session.execute(
        select(GiftCard).where(GiftCard.id.in_(card_ids), GiftCard.status == "in_stock")
    )
    cards = list(cards.scalars().all())
    for c in cards:
        await session.delete(c)
    await session.commit()
    return len(cards)
