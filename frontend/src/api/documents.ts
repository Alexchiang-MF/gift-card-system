import api from './client'

export interface DocumentOut {
  id: number
  doc_type: string
  original_name: string
  file_size: number | null
  upload_date: string
  uploaded_by: string | null
  is_current: boolean
  created_at: string
}

export async function listDocuments(params?: {
  doc_type?: string
  only_current?: boolean
}): Promise<DocumentOut[]> {
  const { data } = await api.get('/documents/', { params })
  return data
}

export async function uploadDocument(
  file: File,
  doc_type: string,
  uploaded_by?: string
): Promise<DocumentOut> {
  const form = new FormData()
  form.append('file', file)
  const params: Record<string, string> = { doc_type }
  if (uploaded_by) params.uploaded_by = uploaded_by
  const { data } = await api.post('/documents/upload', form, { params })
  return data
}

export async function deleteDocument(id: number): Promise<void> {
  await api.delete(`/documents/${id}`)
}

export function getDocumentDownloadUrl(id: number) {
  return `/api/documents/${id}/download`
}
