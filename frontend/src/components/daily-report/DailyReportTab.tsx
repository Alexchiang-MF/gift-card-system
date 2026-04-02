import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listOrders } from '../../api/allocation'
import { getDailyReportUrl } from '../../api/allocation'
import { formatNumber } from '../../lib/barcode'

export default function DailyReportTab() {
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10))

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['daily-orders', reportDate],
    queryFn: () => listOrders({ order_date: reportDate, audit_status: 'audited' }),
  })

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">每日報表</h2>

      <div className="bg-white rounded shadow p-4 flex gap-3 items-center">
        <div>
          <label className="text-xs text-gray-600 block">報表日期</label>
          <input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)}
            className="border rounded px-2 py-1 text-sm" />
        </div>
        <a href={getDailyReportUrl(reportDate)}
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 mt-4">
          匯出 XLSX
        </a>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 text-center">序號</th>
              <th className="p-2 text-left">客戶名稱</th>
              <th className="p-2 text-center">統編</th>
              <th className="p-2 text-left">地址</th>
              <th className="p-2 text-left">收件人</th>
              <th className="p-2 text-center">電話</th>
              <th className="p-2 text-center">面額</th>
              <th className="p-2 text-center">數量</th>
              <th className="p-2 text-center">起始序號</th>
              <th className="p-2 text-center">結束序號</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={10} className="p-4 text-center text-gray-400">載入中...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={10} className="p-4 text-center text-gray-400">無已稽核資料</td></tr>
            ) : orders.map((o) => (
              <tr key={o.id} className="border-t hover:bg-gray-50">
                <td className="p-2 text-center">{o.sequence_no}</td>
                <td className="p-2">{o.customer_name}</td>
                <td className="p-2 text-center">{o.unified_id}</td>
                <td className="p-2">{o.address}</td>
                <td className="p-2">{o.recipient}</td>
                <td className="p-2 text-center">{o.phone}</td>
                <td className="p-2 text-center">${formatNumber(o.denomination)}</td>
                <td className="p-2 text-center">{o.quantity}</td>
                <td className="p-2 text-center font-mono text-xs">{o.start_barcode}</td>
                <td className="p-2 text-center font-mono text-xs">{o.end_barcode}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
