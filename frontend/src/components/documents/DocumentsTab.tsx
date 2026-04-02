import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { listDocuments, uploadDocument, deleteDocument, getDocumentDownloadUrl, DocumentOut } from '../../api/documents'

type TabMode = 'all' | 'sorting_detail' | 'invoice'

export default function DocumentsTab() {
  const qc = useQueryClient()
  const [mode, setMode] = useState<TabMode>('all')
  const [confirmDelete, setConfirmDelete] = useState<DocumentOut | null>(null)
  const [confirmOverwrite, setConfirmOverwrite] = useState<{ file: File; docType: string } | null>(null)

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ['documents', mode],
    queryFn: () => listDocuments({ doc_type: mode === 'all' ? undefined : mode }),
  })

  const uploadMutation = useMutation({
    mutationFn: ({ file, docType }: { file: File; docType: string }) =>
      uploadDocument(file, docType),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['documents'] }),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteDocument(id),
    onSuccess: () => { setConfirmDelete(null); qc.invalidateQueries({ queryKey: ['documents'] }) },
  })

  function handleUpload(docType: string, file: File) {
    const existing = docs.find((d) => d.doc_type === docType && d.is_current)
    if (existing) {
      setConfirmOverwrite({ file, docType })
    } else {
      uploadMutation.mutate({ file, docType })
    }
  }

  const formatSize = (bytes: number | null) =>
    bytes ? `${(bytes / 1024).toFixed(1)} KB` : '-'

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold">資料上傳</h2>

      {/* Upload buttons */}
      <div className="bg-white rounded shadow p-4 flex gap-4 flex-wrap">
        <div>
          <label className="text-sm font-medium block mb-1">上傳理貨明細 (PDF)</label>
          <label className="cursor-pointer px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
            選擇檔案
            <input type="file" accept=".pdf" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload('sorting_detail', f); e.target.value = '' }} />
          </label>
        </div>
        <div>
          <label className="text-sm font-medium block mb-1">上傳發票 (PDF)</label>
          <label className="cursor-pointer px-4 py-2 bg-green-600 text-white rounded text-sm hover:bg-green-700">
            選擇檔案
            <input type="file" accept=".pdf" className="hidden"
              onChange={(e) => { const f = e.target.files?.[0]; if (f) handleUpload('invoice', f); e.target.value = '' }} />
          </label>
        </div>
      </div>

      {/* Sub tabs */}
      <div className="flex gap-1">
        {(['all', 'sorting_detail', 'invoice'] as TabMode[]).map((t) => (
          <button key={t} onClick={() => setMode(t)}
            className={`px-4 py-1.5 rounded text-sm ${mode === t ? 'bg-blue-600 text-white' : 'bg-gray-200 text-gray-700 hover:bg-gray-300'}`}>
            {t === 'all' ? '全部' : t === 'sorting_detail' ? '明細' : '發票'}
          </button>
        ))}
      </div>

      {/* Documents table */}
      <div className="bg-white rounded shadow overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-100">
            <tr>
              <th className="p-2 text-left">檔案名稱</th>
              <th className="p-2 text-center">類型</th>
              <th className="p-2 text-center">大小</th>
              <th className="p-2 text-center">上傳日期</th>
              <th className="p-2 text-center">狀態</th>
              <th className="p-2 text-center">操作</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="p-4 text-center text-gray-400">載入中...</td></tr>
            ) : docs.length === 0 ? (
              <tr><td colSpan={6} className="p-4 text-center text-gray-400">無資料</td></tr>
            ) : docs.map((doc) => (
              <tr key={doc.id} className="border-t hover:bg-gray-50">
                <td className="p-2">{doc.original_name}</td>
                <td className="p-2 text-center">
                  <span className={`px-2 py-0.5 rounded text-xs ${doc.doc_type === 'sorting_detail' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'}`}>
                    {doc.doc_type === 'sorting_detail' ? '明細' : '發票'}
                  </span>
                </td>
                <td className="p-2 text-center">{formatSize(doc.file_size)}</td>
                <td className="p-2 text-center">{doc.upload_date}</td>
                <td className="p-2 text-center">
                  {doc.is_current && <span className="px-2 py-0.5 rounded text-xs bg-green-100 text-green-800">當前</span>}
                </td>
                <td className="p-2 text-center flex gap-2 justify-center">
                  <a href={getDocumentDownloadUrl(doc.id)} target="_blank" rel="noreferrer"
                    className="text-xs bg-gray-600 text-white px-2 py-1 rounded hover:bg-gray-700">下載</a>
                  <button onClick={() => setConfirmDelete(doc)}
                    className="text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700">刪除</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Delete confirm modal */}
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-bold mb-3">確認刪除</h3>
            <p className="text-sm text-gray-600 mb-4">確定要刪除「{confirmDelete.original_name}」？</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmDelete(null)} className="px-4 py-2 border rounded text-sm">取消</button>
              <button onClick={() => deleteMutation.mutate(confirmDelete.id)}
                className="px-4 py-2 bg-red-600 text-white rounded text-sm hover:bg-red-700">刪除</button>
            </div>
          </div>
        </div>
      )}

      {/* Overwrite confirm modal */}
      {confirmOverwrite && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm shadow-xl">
            <h3 className="font-bold mb-3 text-orange-600">確認覆蓋</h3>
            <p className="text-sm text-gray-600 mb-4">
              已存在相同類型的檔案，是否以新檔案「{confirmOverwrite.file.name}」覆蓋？
            </p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmOverwrite(null)} className="px-4 py-2 border rounded text-sm">取消</button>
              <button
                onClick={() => {
                  uploadMutation.mutate(confirmOverwrite)
                  setConfirmOverwrite(null)
                }}
                className="px-4 py-2 bg-orange-600 text-white rounded text-sm hover:bg-orange-700">確認覆蓋</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
