from datetime import date
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from app.models.gift_card import GiftCard
from app.models.inventory import InventorySnapshot, StockWithdrawal, InventoryThreshold
from app.utils.barcode import parse_barcode
from app.utils.sequence_range import compute_ranges
from app.schemas.inventory import SequenceRangeOut, StockSummaryOut, WithdrawalCreate

DENOMINATIONS = [50, 100, 200, 500, 1000]


async def get_monthly_snapshots(
    session: AsyncSession,
    year: int,
    month: int,
) -> list[InventorySnapshot]:
    from calendar import monthrange
    first_day = date(year, month, 1)
    last_day = date(year, month, monthrange(year, month)[1])
    result = await session.execute(
        select(InventorySnapshot)
        .where(
            InventorySnapshot.snapshot_date >= first_day,
            InventorySnapshot.snapshot_date <= last_day,
        )
        .order_by(InventorySnapshot.snapshot_date, InventorySnapshot.denomination)
    )
    return list(result.scalars().all())


async def get_stock_summary(session: AsyncSession) -> list[StockSummaryOut]:
    thresholds = await session.execute(select(InventoryThreshold))
    threshold_map = {t.denomination: t for t in thresholds.scalars().all()}

    result = await session.execute(
        select(GiftCard.denomination, func.count(GiftCard.id))
        .where(GiftCard.status == "in_stock")
        .group_by(GiftCard.denomination)
    )
    counts = {row[0]: row[1] for row in result}

    summary = []
    for denom in DENOMINATIONS:
        total = counts.get(denom, 0)
        t = threshold_map.get(denom)
        if t:
            if total <= t.critical_level:
                status = "critical"
            elif total <= t.warning_level:
                status = "warning"
            else:
                status = "ok"
        else:
            status = "ok"
        summary.append(StockSummaryOut(denomination=denom, total=total, status=status))
    return summary


async def get_sequence_ranges(
    session: AsyncSession,
    denomination: int,
) -> SequenceRangeOut:
    result = await session.execute(
        select(GiftCard.seq_digits)
        .where(GiftCard.denomination == denomination, GiftCard.status == "in_stock")
    )
    seq_list = [row[0] for row in result]
    ranges = compute_ranges(seq_list)
    return SequenceRangeOut(denomination=denomination, ranges=ranges, total_in_stock=len(seq_list))


async def withdraw_by_range(
    session: AsyncSession,
    data: WithdrawalCreate,
) -> StockWithdrawal:
    start_parsed = parse_barcode(data.start_barcode)
    end_parsed = parse_barcode(data.end_barcode)

    if start_parsed.denomination != end_parsed.denomination:
        raise ValueError("起始與結束條碼面額不一致")

    start_seq = int(start_parsed.seq_digits)
    end_seq = int(end_parsed.seq_digits)

    if start_seq > end_seq:
        raise ValueError("起始序號不可大於結束序號")

    # Find cards in range
    cards = await session.execute(
        select(GiftCard).where(
            GiftCard.denomination == start_parsed.denomination,
            GiftCard.status == "in_stock",
            GiftCard.seq_digits >= start_parsed.seq_digits,
            GiftCard.seq_digits <= end_parsed.seq_digits,
        )
    )
    card_list = list(cards.scalars().all())
    for card in card_list:
        card.status = "withdrawn"

    withdrawal = StockWithdrawal(
        withdrawal_date=data.withdrawal_date,
        start_barcode=data.start_barcode,
        end_barcode=data.end_barcode,
        denomination=start_parsed.denomination,
        quantity=len(card_list),
        reason=data.reason,
        operator=data.operator,
    )
    session.add(withdrawal)
    await session.commit()
    await session.refresh(withdrawal)
    return withdrawal


async def update_threshold(
    session: AsyncSession,
    denomination: int,
    warning_level: int,
    critical_level: int,
) -> InventoryThreshold:
    existing = await session.get(InventoryThreshold, denomination)
    if existing:
        existing.warning_level = warning_level
        existing.critical_level = critical_level
    else:
        existing = InventoryThreshold(
            denomination=denomination,
            warning_level=warning_level,
            critical_level=critical_level,
        )
        session.add(existing)
    await session.commit()
    await session.refresh(existing)
    return existing
