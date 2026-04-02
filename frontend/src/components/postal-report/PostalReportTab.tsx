import { useState } from 'react'
import api from '../../api/client'
import { computePostalEncoding } from '../../lib/postalEncoding'

interface PostalRow {
  id: number
  sequence_no: number
  postal_code: string
  name: string
  sender_address: string
  weight: string
  postage: string
}

let _id = 0

export default function PostalReportTab() {
  const [rows, setRows] = useState<PostalRow[]>([
    { id: _id++, sequence_no: 1, postal_code: '', name: '', sender_address: '', weight: '', postage: '' }
  ])
  const [exporting, setExporting] = useState(false)

  const update = (id: number, field: keyof PostalRow, value: string) => {
    setRows((prev) => prev.map((r) => r.id === id ? { ...r, [field]: value } : r))
  }

  const addRow = () => {
    setRows((prev) => [...prev, {
      id: _id++,
      sequence_no: prev.length + 1,
      postal_code: '', name: '', sender_address: '', weight: '', postage: ''
    }])
  }

  const removeRow = (id: number) => setRows((prev) => prev.filter((r) => r.id !== id))

  async function handleExport() {
    setExporting(true)
    try {
      const payload = rows.map((r) => ({
        sequence_no: r.sequence_no,
        postal_code: r.postal_code,
        name: r.name,
        sender_address: r.sender_address,
        weight: r.weight ? Number(r.weight) : null,
        postage: r.postage ? Number(r.postage) : null,
      }))
      const res = await api.post('/postal/export', payload, { responseType: 'blob' })
      const url = URL.createObjectURL(new Blob([res.data]))
      const a = document.createElement('a')
      a.href = url; a.download = 'postal_report.xlsx'; a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">郵局寄件報表</h2>

      <div className="bg-white rounded shadow p-4 space-y-3">
        <div className="flex justify-between items-center">
          <button onClick={addRow} className="text-sm bg-green-600 text-white px-3 py-1.5 rounded hover:bg-green-700">
            + 新增列
          </button>
          <button onClick={handleExport} disabled={exporting}
            className="text-sm bg-blue-600 text-white px-4 py-1.5 rounded hover:bg-blue-700 disabled:opacity-50">
            匯出 XLSX
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="p-2">序號</th>
                <th className="p-2">郵遞區號</th>
                <th className="p-2">編碼（自動）</th>
                <th className="p-2">姓名</th>
                <th className="p-2">寄件地址</th>
                <th className="p-2">重量(g)</th>
                <th className="p-2">郵資</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t">
                  <td className="p-1"><input type="number" value={r.sequence_no}
                    onChange={(e) => update(r.id, 'sequence_no', e.target.value)}
                    className="border rounded px-1 py-0.5 text-sm w-14 text-center" /></td>
                  <td className="p-1"><input value={r.postal_code}
                    onChange={(e) => update(r.id, 'postal_code', e.target.value)}
                    className="border rounded px-1 py-0.5 text-sm w-20 font-mono" /></td>
                  <td className="p-1 text-center font-mono text-blue-700">
                    {computePostalEncoding(r.postal_code) || '-'}
                  </td>
                  <td className="p-1"><input value={r.name}
                    onChange={(e) => update(r.id, 'name', e.target.value)}
                    className="border rounded px-1 py-0.5 text-sm w-28" /></td>
                  <td className="p-1"><input value={r.sender_address}
                    onChange={(e) => update(r.id, 'sender_address', e.target.value)}
                    className="border rounded px-1 py-0.5 text-sm w-48" /></td>
                  <td className="p-1"><input type="number" value={r.weight}
                    onChange={(e) => update(r.id, 'weight', e.target.value)}
                    className="border rounded px-1 py-0.5 text-sm w-20" /></td>
                  <td className="p-1"><input type="number" value={r.postage}
                    onChange={(e) => update(r.id, 'postage', e.target.value)}
                    className="border rounded px-1 py-0.5 text-sm w-20" /></td>
                  <td className="p-1">
                    <button onClick={() => removeRow(r.id)} className="text-red-500 hover:text-red-700 text-xs">刪除</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
