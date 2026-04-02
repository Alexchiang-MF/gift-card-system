import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { addBarcodes, listReceipts, deleteCards, getExportUrl, GiftCardOut, BatchImportResult } from '../../api/receipt'
import { parseBarcode, isValidBarcode, formatNumber, DENOMINATIONS } from '../../lib/barcode'
import BarcodeHighlight from '../shared/BarcodeHighlight'
import * as XLSX from 'xlsx'

export default function ReceiptTab() {
  const qc = useQueryClient()
  const [barcodeInput, setBarcodeInput] = useState('')
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().slice(0, 10))
  const [filterDenom, setFilterDenom] = useState<number | undefined>()
  const [filterStart, setFilterStart] = useState('')
  const [filterEnd, setFilterEnd] = useState('')
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [lastResult, setLastResult] = useState<BatchImportResult | null>(null)
  const [duplicateModal, setDuplicateModal] = useState<{ barcode: string; existing_date: string }[]>([])
  const [forceDups, setForceDups] = useState<Set<string>>(new Set())

  const { data: cards = [], isLoading } = useQuery({
    queryKey: ['receipts', filterStart, filterEnd, filterDenom],
    queryFn: () => listReceipts({ start_date: filterStart || undefined, end_date: filterEnd || undefined, denomination: filterDenom }),
  })

  const addMutation = useMutation({
    mutationFn: ({ barcodes, force }: { barcodes: string[]; force: string[] }) =>
      addBarcodes(barcodes, receiptDate, undefined, force),
    onSuccess: (result) => {
      setLastResult(result)
      if (result.duplicates.length > 0) setDuplicateModal(result.duplicates)
      qc.invalidateQueries({ queryKey: ['receipts'] })
      setBarcodeInput('')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => deleteCards([...selectedIds]),
    onSuccess: () => {
      setSelectedIds(new Set())
      qc.invalidateQueries({ queryKey: ['receipts'] })
    },
  })

  function handleSingleEntry() {
    const lines = barcodeInput.trim().split(/\s+/).filter(Boolean)
    if (!lines.length) return
    addMutation.mutate({ barcodes: lines, force: [] })
  }

  async function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const buf = await file.arrayBuffer()
    const wb = XLSX.read(buf)
    const ws = wb.Sheets[wb.SheetNames[0]]
    const rows: string[][] = XLSX.utils.sheet_to_json(ws, { header: 1 })
    const barcodes = rows.flat().map(String).filter(isValidBarcode)
    addMutation.mutate({ barcodes, force: [] })
    e.target.value = ''
  }

  function toggleSelect(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const denomSummary = DENOMINATIONS.map((d) => ({
    denom: d,
    count: cards.filter((c) => c.denomination === d && c.status === 'in_stock').length,
  }))

  const boxCount = (count: number) => Math.floor(count / 3000)

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">入庫管理</h2>

      {/* Input panel */}
      <div className="bg-white rounded shadow p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-sm font-medium">入庫日期</label>
          <input type="date" value={receiptDate} onChange={(e) => setReceiptDate(e.target.value)}
            className="border rounded px-2 py-1 text-sm w-full" />
          <label className="text-sm font-medium">條碼輸入（每行一筆）</label>
          <textarea value={barcodeInput} onChange={(e) => setBarcodeInput(e.target.value)}
            rows={4} className="border rounded px-2 py-1 text-sm w-full font-mono"
            placeholder="E100000000000011" />
          <button onClick={handleSingleEntry} disabled={addMutation.isPending}
            className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 disabled:opacity-50">
            新增條碼
          </button>
        </div>
        <div className="space-y-2">
          <label className="text-sm font-medium">批次匯入 (.xlsx)</label>
          <input type="file" accept=".xlsx" onChange={handleFileImport}
            className="text-sm" />
          {lastResult && (
            <div className="text-sm mt-2 space-y-1">
              <p className="text-green-700">成功入庫：{lastResult.inserted} 筆</p>
              {lastResult.duplicates.length > 0 && (
                <p className="text-orange-600">重複：{lastResult.duplicates.length} 筆</p>
              )}
              {lastResult.invalid.length > 0 && (
                <p className="text-red-600">無效：{lastResult.invalid.length} 筆</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Denomination summary */}
      <div className="bg-white rounded shadow p-4">
        <h3 className="font-medium mb-3">各面額庫存摘要</h3>
        <div className="grid grid-cols-5 gap-3">
          {denomSummary.map(({ denom, count }) => (
            <div key={denom} className="border rounded p-3 text-center">
              <div className="text-lg font-bold text-blue-700">${formatNumber(denom)}</div>
              <div className="text-2xl font-bold">{formatNumber(count)}</div>
              <div className="text-xs text-gray-500">{boxCount(count)} 箱 ({count % 3000}/3000)</div>
            </div>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded shadow p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs text-gray-600 block">起始日期</label>
          <input type="date" value={filterStart} onChange={(e) => setFilterStart(e.target.value)}
            className="border rounded px-2 py-1 text-sm" />
        </div>
        <div>
          <label className="text-xs text-gray-600 block">結束日期</label>
          <input type="date" value={filterEnd} onChange={(e) => setFilterEnd(e.target.value)}
            className="border rounded px-2 py-1 text-sm" />
        </div>
        <div>
          <label className="text-xs text-gray-600 block">面額</label>
          <select value={filterDenom ?? ''} onChange={(e) => setFilterDenom(e.target.value ? Number(e.target.value) : undefined)}
            className="border rounded px-2 py-1 text-sm">
            <option value="">全部</option>
            {DENOMINATIONS.map((d) => <option key={d} value={d}>${d}</option>)}
          </select>
        </div>
        <a href={getExportUrl({ start_date: filterStart || undefined, end_date: filterEnd || undefined, denomination: filterDenom })}
          className="bg-gray-600 text-white px-3 py-1.5 rounded text-sm hover:bg-gray-700">
          匯出 XLSX
        </a>
        {selectedIds.size > 0 && (
          <button onClick={() => deleteMutation.mutate()} disabled={deleteMutation.isPending}
            className="bg-red-600 text-white px-3 py-1.5 rounded text-sm hover:bg-red-700 disabled:opacity-50">
            刪除選取 ({selectedIds.size})
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 w-8"><input type="checkbox" onChange={(e) => {
                if (e.target.checked) setSelectedIds(new Set(cards.map((c) => c.id)))
                else setSelectedIds(new Set())
              }} /></th>
              <th className="p-2 text-left">條碼</th>
              <th className="p-2 text-center">面額</th>
              <th className="p-2 text-center">序號</th>
              <th className="p-2 text-center">狀態</th>
              <th className="p-2 text-center">入庫日期</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="p-4 text-center text-gray-400">載入中...</td></tr>
            ) : cards.length === 0 ? (
              <tr><td colSpan={6} className="p-4 text-center text-gray-400">無資料</td></tr>
            ) : cards.map((card) => (
              <tr key={card.id} className="border-t hover:bg-gray-50">
                <td className="p-2 text-center">
                  <input type="checkbox" checked={selectedIds.has(card.id)} onChange={() => toggleSelect(card.id)} />
                </td>
                <td className="p-2"><BarcodeHighlight barcode={card.barcode} /></td>
                <td className="p-2 text-center">${formatNumber(card.denomination)}</td>
                <td className="p-2 text-center font-mono text-xs">{card.seq_digits}</td>
                <td className="p-2 text-center">
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    card.status === 'in_stock' ? 'bg-green-100 text-green-800' :
                    card.status === 'allocated' ? 'bg-blue-100 text-blue-800' :
                    'bg-gray-100 text-gray-600'
                  }`}>{card.status}</span>
                </td>
                <td className="p-2 text-center">{card.received_date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Duplicate warning modal */}
      {duplicateModal.length > 0 && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg shadow-xl">
            <h3 className="text-lg font-bold mb-4 text-orange-600">發現重複條碼</h3>
            <div className="max-h-60 overflow-y-auto space-y-1 mb-4">
              {duplicateModal.map((d) => (
                <label key={d.barcode} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={forceDups.has(d.barcode)}
                    onChange={() => setForceDups((prev) => {
                      const next = new Set(prev)
                      next.has(d.barcode) ? next.delete(d.barcode) : next.add(d.barcode)
                      return next
                    })} />
                  <span className="font-mono">{d.barcode}</span>
                  <span className="text-gray-400">（原始入庫：{d.existing_date}）</span>
                </label>
              ))}
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setDuplicateModal([]); setForceDups(new Set()) }}
                className="px-4 py-2 border rounded text-sm hover:bg-gray-100">取消</button>
              <button
                onClick={() => {
                  addMutation.mutate({ barcodes: [...forceDups], force: [...forceDups] })
                  setDuplicateModal([])
                  setForceDups(new Set())
                }}
                className="px-4 py-2 bg-orange-600 text-white rounded text-sm hover:bg-orange-700">
                強制插入已選取
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
