import { useState, useEffect } from 'react'
import { useSyncStore } from '../../store/sync.store'
import ReceiptTab from '../receipt/ReceiptTab'
import AllocationTab from '../allocation/AllocationTab'
import InventoryTab from '../inventory/InventoryTab'
import DailyReportTab from '../daily-report/DailyReportTab'
import ShippingLabelsTab from '../shipping-labels/ShippingLabelsTab'
import PostalReportTab from '../postal-report/PostalReportTab'
import DocumentsTab from '../documents/DocumentsTab'

const TABS = [
  { id: 'receipt', label: '入庫管理' },
  { id: 'allocation', label: '理貨配號' },
  { id: 'inventory', label: '庫存報表' },
  { id: 'daily', label: '每日報表' },
  { id: 'labels', label: '出貨標籤' },
  { id: 'postal', label: '郵局寄件報表' },
  { id: 'documents', label: '資料上傳' },
]

export default function AppShell() {
  const [activeTab, setActiveTab] = useState('receipt')
  const { enabled, unsyncedCount, toggleSync, connect } = useSyncStore()

  useEffect(() => {
    connect()
  }, [connect])

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-blue-700 text-white px-4 py-3 flex items-center justify-between shadow">
        <h1 className="text-lg font-bold">禮物卡理貨及庫存管理系統 v3</h1>
        <button
          onClick={toggleSync}
          className={`flex items-center gap-2 px-3 py-1.5 rounded text-sm font-medium transition-colors ${
            enabled
              ? 'bg-green-500 hover:bg-green-600'
              : 'bg-gray-500 hover:bg-gray-600'
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${enabled ? 'bg-white animate-pulse' : 'bg-gray-300'}`} />
          {enabled ? '同步中' : `同步已關閉${unsyncedCount > 0 ? ` (${unsyncedCount})` : ''}`}
        </button>
      </header>

      {/* Tab bar */}
      <nav className="bg-white border-b flex overflow-x-auto">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-5 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      {/* Content */}
      <main className="p-4">
        {activeTab === 'receipt' && <ReceiptTab />}
        {activeTab === 'allocation' && <AllocationTab />}
        {activeTab === 'inventory' && <InventoryTab />}
        {activeTab === 'daily' && <DailyReportTab />}
        {activeTab === 'labels' && <ShippingLabelsTab />}
        {activeTab === 'postal' && <PostalReportTab />}
        {activeTab === 'documents' && <DocumentsTab />}
      </main>
    </div>
  )
}
