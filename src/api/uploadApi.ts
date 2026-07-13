import { apiFormRequest } from './httpClient'
import type { ApiResponse, UploadedFileMeta } from '../types/api'

export const uploadImage = (file: File, petId?: string) => {
  const formData = new FormData()

  formData.append('file', file)

  if (petId) {
    formData.append('petId', petId)
  }

  return apiFormRequest<ApiResponse<{ file: UploadedFileMeta }>>(
    '/uploads/image',
    formData,
    {
      method: 'POST',
    },
  )
}
