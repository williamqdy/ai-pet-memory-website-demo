import type { AlbumPhoto } from '../types'
import type {
  ApiResponse,
  BackendAlbumPhoto,
  CreateAlbumPhotoInput,
  UpdateAlbumPhotoInput,
} from '../types/api'
import { apiRequest } from './httpClient'
import { backendStatusToFrontendStatus } from './petApi'

export type FrontendAlbumPhoto = AlbumPhoto & {
  clientRequestId?: string
  createdAt: string
  updatedAt: string
  uploadedFileId: string
}

export const backendAlbumPhotoToFrontend = (
  photo: BackendAlbumPhoto,
): FrontendAlbumPhoto => ({
  clientRequestId: photo.clientRequestId || undefined,
  createdAt: photo.createdAt,
  date: photo.date.slice(0, 10),
  id: photo.id,
  image: photo.imageUrl,
  note: photo.note || undefined,
  petId: photo.petId,
  status: backendStatusToFrontendStatus(photo.status),
  updatedAt: photo.updatedAt,
  uploadedFileId: photo.uploadedFileId,
})

export const listAlbumPhotos = (petId: string) =>
  apiRequest<ApiResponse<{ photos: BackendAlbumPhoto[] }>>(
    `/pets/${petId}/album-photos`,
  )

export const getAlbumPhoto = (petId: string, photoId: string) =>
  apiRequest<ApiResponse<{ photo: BackendAlbumPhoto }>>(
    `/pets/${petId}/album-photos/${photoId}`,
  )

export const createAlbumPhoto = (petId: string, input: CreateAlbumPhotoInput) =>
  apiRequest<ApiResponse<{ photo: BackendAlbumPhoto }>>(
    `/pets/${petId}/album-photos`,
    { body: input, method: 'POST' },
  )

export const updateAlbumPhoto = (
  petId: string,
  photoId: string,
  input: UpdateAlbumPhotoInput,
) =>
  apiRequest<ApiResponse<{ photo: BackendAlbumPhoto }>>(
    `/pets/${petId}/album-photos/${photoId}`,
    { body: input, method: 'PATCH' },
  )

export const deleteAlbumPhoto = (petId: string, photoId: string) =>
  apiRequest<ApiResponse<{ id: string }>>(
    `/pets/${petId}/album-photos/${photoId}`,
    { method: 'DELETE' },
  )
