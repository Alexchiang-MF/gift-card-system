import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getMonthlySnapshots, getStockSummary, getSequenceRanges,
  withdraw, updateThreshold
} from '../../api/inventory'
import { formatNumber, DENOMINATIONS } from '../../lib/barcode'
import BarcodeHighlight from '../shared/BarcodeHighlight'

export default function InventoryTab() {
  const qc = useQueryClient()
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth() + 1)
  const [selectedDenom, setSelectedDenom] = useState(100)
  const [thresholdForm, setThresholdForm] = useState({ denomination: 100, warning_level: 500, critical_level: 100 })
  const [withdrawForm, setWithdrawForm] = useState({
    withdrawal_date: now.toISOString().slice(0, 10),
    start_barcode: '',
    end_barcode: '',
    reason: '',
  })

  const { data: snapshots = [] } = useQuery({
    queryKey: ['snapshots', year, month],
    queryFn: () => getMonthlySnapshots(year, month),
  })

  const { data: summary = [] } = useQuery({
    queryKey: ['stock-summary'],
    queryFn: getStockSummary,
  })

  const { data: rangesData } = useQuery({
    queryKey: ['ranges', selectedDenom],
    queryFn: () => getSequenceRanges(selectedDenom),
  })

  const withdrawMutation = useMutation({
    mutationFn: () => withdraw(withdrawForm),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['stock-summary'] }); qc.invalidateQueries({ queryKey: ['ranges'] }) },
  })

  const thresholdMutation = useMutation({
    mutationFn: () => updateThreshold(thresholdForm),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['stock-summary'] }),
  })

  // Group snapshots by date
  const dateMap = new Map<string, typeof snapshots[0][]>()
  for (const s of snapshots) {
    const arr = dateMap.get(s.snapshot_date) || []
    arr.push(s)
    dateMap.set(s.snapshot_date, arr)
  }

  const statusColor = (status: string) =>
    status === 'critical' ? 'bg-red-100 text-red-800 border-red-300' :
    status === 'warning' ? 'bg-yellow-100 text-yellow-800 border-yellow-300' :
    'bg-green-100 text-green-800 border-green-300'

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">庫存報表</h2>

      {/* Stock summary 2:8 layout */}
      <div className="grid grid-cols-10 gap-4">
        <div className="col-span-2 space-y-2">
          <h3 className="font-medium text-sm">目前庫存</h3>
          {summary.map((s) => (
            <div key={s.denomination} className={`border rounded p-2 text-center text-sm ${statusColor(s.status)}`}>
              <div className="font-bold">${formatNumber(s.denomination)}</div>
              <div className="text-lg font-bold">{formatNumber(s.total)}</div>
              {s.status !== 'ok' && <div className="text-xs font-semibold">{s.status === 'critical' ? '⚠ 嚴重不足' : '⚠ 庫存偏低'}</div>}
            </div>
          ))}
        </div>

        <div className="col-span-8 space-y-4">
          {/* Monthly query */}
          <div className="bg-white rounded shadow p-4">
            <div className="flex gap-3 items-center mb-3">
              <h3 className="font-medium">每月查詢</h3>
              <input type="number" value={year} onChange={(e) => setYear(Number(e.target.value))}
                className="border rounded px-2 py-1 text-sm w-24" min={2020} max={2100} />
              <select value={month} onChange={(e) => setMonth(Number(e.target.value))}
                className="border rounded px-2 py-1 text-sm">
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{i + 1} 月</option>
                ))}
              </select>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-2">日期</th>
                    <th className="p-2">面額</th>
                    <th className="p-2">期初</th>
                    <th className="p-2 text-green-700">入庫</th>
                    <th className="p-2 text-red-600">出庫</th>
                    <th className="p-2">期末</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshots.length === 0 ? (
                    <tr><td colSpan={6} className="p-4 text-center text-gray-400">無資料</td></tr>
                  ) : snapshots.map((s, i) => (
                    <tr key={i} className="border-t">
                      <td className="p-2 text-center">{s.snapshot_date}</td>
                      <td className="p-2 text-center">${formatNumber(s.denomination)}</td>
                      <td className="p-2 text-center">{formatNumber(s.opening_stock)}</td>
                      <td className="p-2 text-center text-green-700">+{formatNumber(s.inflow)}</td>
                      <td className="p-2 text-center text-red-600">-{formatNumber(s.outflow)}</td>
                      <td className="p-2 text-center font-bold">{formatNumber(s.closing_stock)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sequence ranges */}
          <div className="bg-white rounded shadow p-4">
            <div className="flex gap-3 items-center mb-3">
              <h3 className="font-medium">序號庫存明細</h3>
              <select value={selectedDenom} onChange={(e) => setSelectedDenom(Number(e.target.value))}
                className="border rounded px-2 py-1 text-sm">
                {DENOMINATIONS.map((d) => <option key={d} value={d}>${d}</option>)}
              </select>
              {rangesData && <span className="text-sm text-gray-600">在庫：{formatNumber(rangesData.total_in_stock)} 張</span>}
            </div>
            <div className="space-y-1 max-h-60 overflow-y-auto">
              {rangesData?.ranges.map((r, i) => (
                <div key={i} className="flex items-center gap-4 text-sm border-b py-1">
                  <BarcodeHighlight barcode={'0' + '0000' + r.start + '0'} />
                  <span className="text-gray-400">~</span>
                  <BarcodeHighlight barcode={'0' + '0000' + r.end + '0'} />
                  <span className="text-gray-600 ml-auto">{formatNumber(r.count)} 張</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Threshold & Withdrawal */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded shadow p-4 space-y-3">
          <h3 className="font-medium">警示門檻設定</h3>
          <div className="flex gap-2 items-center">
            <select value={thresholdForm.denomination}
              onChange={(e) => setThresholdForm((p) => ({ ...p, denomination: Number(e.target.value) }))}
              className="border rounded px-2 py-1 text-sm">
              {DENOMINATIONS.map((d) => <option key={d} value={d}>${d}</option>)}
            </select>
            <input type="number" placeholder="警示值" value={thresholdForm.warning_level}
              onChange={(e) => setThresholdForm((p) => ({ ...p, warning_level: Number(e.target.value) }))}
              className="border rounded px-2 py-1 text-sm w-24" />
            <input type="number" placeholder="嚴重值" value={thresholdForm.critical_level}
              onChange={(e) => setThresholdForm((p) => ({ ...p, critical_level: Number(e.target.value) }))}
              className="border rounded px-2 py-1 text-sm w-24" />
            <button onClick={() => thresholdMutation.mutate()}
              className="bg-blue-600 text-white px-3 py-1 rounded text-sm hover:bg-blue-700">儲存</button>
          </div>
        </div>

        <div className="bg-white rounded shadow p-4 space-y-3">
          <h3 className="font-medium">庫存出庫</h3>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div>
              <label className="text-xs text-gray-600 block">出庫日期</label>
              <input type="date" value={withdrawForm.withdrawal_date}
                onChange={(e) => setWithdrawForm((p) => ({ ...p, withdrawal_date: e.target.value }))}
                className="border rounded px-2 py-1 text-sm w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-600 block">原因</label>
              <input value={withdrawForm.reason}
                onChange={(e) => setWithdrawForm((p) => ({ ...p, reason: e.target.value }))}
                className="border rounded px-2 py-1 text-sm w-full" />
            </div>
            <div>
              <label className="text-xs text-gray-600 block">起始條碼</label>
              <input value={withdrawForm.start_barcode}
                onChange={(e) => setWithdrawForm((p) => ({ ...p, start_barcode: e.target.value }))}
                className="border rounded px-2 py-1 text-sm w-full font-mono" />
            </div>
            <div>
              <label className="text-xs text-gray-600 block">結束條碼</label>
              <input value={withdrawForm.end_barcode}
                onChange={(e) => setWithdrawForm((p) => ({ ...p, end_barcode: e.target.value }))}
                className="border rounded px-2 py-1 text-sm w-full font-mono" />
            </div>
          </div>
          <button onClick={() => withdrawMutation.mutate()} disabled={withdrawMutation.isPending}
            className="bg-red-600 text-white px-4 py-2 rounded text-sm hover:bg-red-700 disabled:opacity-50">
            執行出庫
          </button>
        </div>
      </div>
    </div>
  )
}
