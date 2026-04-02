import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { listOrders, getShippingLabelsUrl } from '../../api/allocation'

export default function ShippingLabelsTab() {
  const [orderDate, setOrderDate] = useState(new Date().toISOString().slice(0, 10))

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['label-orders', orderDate],
    queryFn: () => listOrders({ order_date: orderDate }),
  })

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">出貨標籤</h2>

      <div className="bg-white rounded shadow p-4 flex gap-3 items-center">
        <div>
          <label className="text-xs text-gray-600 block">訂單日期</label>
          <input type="date" value={orderDate} onChange={(e) => setOrderDate(e.target.value)}
            className="border rounded px-2 py-1 text-sm" />
        </div>
        <a href={getShippingLabelsUrl(orderDate)}
          className="bg-blue-600 text-white px-4 py-2 rounded text-sm hover:bg-blue-700 mt-4">
          匯出標籤 XLSX
        </a>
      </div>

      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 text-center">序號</th>
              <th className="p-2 text-left">客戶名稱</th>
              <th className="p-2 text-center">統編/客戶代號</th>
              <th className="p-2 text-left">地址</th>
              <th className="p-2 text-left">收件人</th>
              <th className="p-2 text-center">電話</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="p-4 text-center text-gray-400">載入中...</td></tr>
            ) : orders.length === 0 ? (
              <tr><td colSpan={6} className="p-4 text-center text-gray-400">無資料</td></tr>
            ) : orders.map((o) => (
              <tr key={o.id} className="border-t hover:bg-gray-50">
                <td className="p-2 text-center">{o.sequence_no}</td>
                <td className="p-2">{o.customer_name}</td>
                <td className="p-2 text-center">{o.unified_id}</td>
                <td className="p-2">{o.address}</td>
                <td className="p-2">{o.recipient}</td>
                <td className="p-2 text-center">{o.phone}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
