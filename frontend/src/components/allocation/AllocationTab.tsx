import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  listOrders, importOrdersXlsx, autoAllocate, auditOrder,
  getDailyReportUrl, getShippingLabelsUrl, getOrderTemplateUrl
} from '../../api/allocation'
import { formatNumber } from '../../lib/barcode'

export default function AllocationTab() {
  const qc = useQueryClient()
  const [filterDate, setFilterDate] = useState(new Date().toISOString().slice(0, 10))
  const [filterType, setFilterType] = useState('')
  const [importType, setImportType] = useState('FP')
  const [auditModal, setAuditModal] = useState<number | null>(null)
  const [auditForm, setAuditForm] = useState({ start_barcode: '', end_barcode: '', postal_tracking: '' })
  const [allocResult, setAllocResult] = useState<{ allocated: number; failed: any[] } | null>(null)

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['orders', filterDate, filterType],
    queryFn: () => listOrders({ order_date: filterDate || undefined, order_type: filterType || undefined }),
  })

  const importMutation = useMutation({
    mutationFn: (file: File) => importOrdersXlsx(file, importType, filterDate),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['orders'] }),
  })

  const allocateMutation = useMutation({
    mutationFn: () => autoAllocate(filterDate, filterType || undefined),
    onSuccess: (r) => { setAllocResult(r); qc.invalidateQueries({ queryKey: ['orders'] }) },
  })

  const auditMutation = useMutation({
    mutationFn: () => auditOrder({ order_id: auditModal!, ...auditForm }),
    onSuccess: () => { setAuditModal(null); qc.invalidateQueries({ queryKey: ['orders'] }) },
  })

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">理貨配號</h2>

      {/* Filters & Actions */}
      <div className="bg-white rounded shadow p-4 flex flex-wrap gap-3 items-end">
        <div>
          <label className="text-xs text-gray-600 block">配號日期</label>
          <input type="date" value={filterDate} onChange={(e) => setFilterDate(e.target.value)}
            className="border rounded px-2 py-1 text-sm" />
        </div>
        <div>
          <label className="text-xs text-gray-600 block">訂單類型</label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
            className="border rounded px-2 py-1 text-sm">
            <option value="">全部</option>
            <option value="共約">共約</option>
            <option value="傳真">傳真</option>
            <option value="FP">FP</option>
          </select>
        </div>
        <div className="flex gap-2">
          {/* Gray - download template */}
          <a href={getOrderTemplateUrl()}
            className="px-3 py-1.5 bg-gray-500 text-white rounded text-sm hover:bg-gray-600">
            下載範本
          </a>

          {/* Green - import */}
          <label className="px-3 py-1.5 bg-green-600 text-white rounded text-sm hover:bg-green-700 cursor-pointer">
            匯入訂單
            <input type="file" accept=".xlsx" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) importMutation.mutate(f); e.target.value = '' }} />
          </label>

          {/* Red - auto-allocate */}
          <button onClick={() => allocateMutation.mutate()} disabled={allocateMutation.isPending}
            className="px-3 py-1.5 bg-red-600 text-white rounded text-sm hover:bg-red-700 disabled:opacity-50">
            自動配號
          </button>

          {/* Blue - picking list */}
          <a href={getShippingLabelsUrl(filterDate)}
            className="px-3 py-1.5 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
            揀貨清單
          </a>

          {/* Orange - audit report */}
          <a href={getDailyReportUrl(filterDate)}
            className="px-3 py-1.5 bg-orange-500 text-white rounded text-sm hover:bg-orange-600">
            稽核報表
          </a>
        </div>
      </div>

      {allocResult && (
        <div className="bg-green-50 border border-green-200 rounded p-3 text-sm">
          自動配號完成：{allocResult.allocated} 筆成功
          {allocResult.failed.length > 0 && <span className="text-red-600 ml-2">，{allocResult.failed.length} 筆失敗</span>}
        </div>
      )}

      {/* Orders table */}
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 text-center">序號</th>
              <th className="p-2 text-left">客戶名稱</th>
              <th className="p-2 text-center">面額</th>
              <th className="p-2 text-center">數量</th>
              <th className="p-2 text-left">收件人</th>
              <th className="p-2 text-left">電話</th>
              <th className="p-2 text-center">類型</th>
              <th className="p-2 text-center">狀態</th>
              <th className="p-2 text-center">起始條碼</th>
              <th className="p-2 text-center">操作</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={10} className="p-4 text-center text-gray-400">載入中...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={10} className="p-4 text-center text-gray-400">無資料</td></tr>
            ) : orders.map((o) => (
              <tr key={o.id} className="border-t hover:bg-gray-50">
                <td className="p-2 text-center">{o.sequence_no}</td>
                <td className="p-2">{o.customer_name}</td>
                <td className="p-2 text-center">${formatNumber(o.denomination)}</td>
                <td className="p-2 text-center">{o.quantity}</td>
                <td className="p-2">{o.recipient}</td>
                <td className="p-2">{o.phone}</td>
                <td className="p-2 text-center">{o.order_type}</td>
                <td className="p-2 text-center">
                  <span className={`px-2 py-0.5 rounded text-xs ${
                    o.audit_status === 'audited' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                  }`}>{o.audit_status === 'audited' ? '已稽核' : '待稽核'}</span>
                </td>
                <td className="p-2 text-center font-mono text-xs">{o.start_barcode || '-'}</td>
                <td className="p-2 text-center">
                  {o.audit_status !== 'audited' && (
                    <button onClick={() => { setAuditModal(o.id); setAuditForm({ start_barcode: o.start_barcode || '', end_barcode: o.end_barcode || '', postal_tracking: '' }) }}
                      className="text-xs bg-indigo-600 text-white px-2 py-1 rounded hover:bg-indigo-700">
                      稽核
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit modal */}
      {auditModal !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md shadow-xl space-y-3">
            <h3 className="text-lg font-bold">稽核訂單</h3>
            <div>
              <label className="text-sm font-medium block mb-1">起始條碼</label>
              <input value={auditForm.start_barcode}
                onChange={(e) => setAuditForm((p) => ({ ...p, start_barcode: e.target.value }))}
                className="border rounded px-2 py-1 text-sm w-full font-mono" />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">結束條碼</label>
              <input value={auditForm.end_barcode}
                onChange={(e) => setAuditForm((p) => ({ ...p, end_barcode: e.target.value }))}
                className="border rounded px-2 py-1 text-sm w-full font-mono" />
            </div>
            <div>
              <label className="text-sm font-medium block mb-1">郵局追蹤號碼</label>
              <input value={auditForm.postal_tracking}
                onChange={(e) => setAuditForm((p) => ({ ...p, postal_tracking: e.target.value }))}
                className="border rounded px-2 py-1 text-sm w-full" />
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button onClick={() => setAuditModal(null)} className="px-4 py-2 border rounded text-sm">取消</button>
              <button onClick={() => auditMutation.mutate()} disabled={auditMutation.isPending}
                className="px-4 py-2 bg-indigo-600 text-white rounded text-sm hover:bg-indigo-700 disabled:opacity-50">
                確認稽核
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
