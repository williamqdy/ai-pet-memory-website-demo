export type ApiResponse<T> = {
  data: T
  message?: string
}

export type AuthUser = {
  id: string
  email: string
  name?: string | null
  createdAt: string
}

export type AuthResponse = {
  user: AuthUser
  accessToken: string
}

export type BackendPetStatus = 'living' | 'memorial'

export type BackendPet = {
  id: string
  userId: string
  name: string
  species: string
  breed?: string | null
  gender?: string | null
  birthday?: string | null
  arrivalDate?: string | null
  memorialDate?: string | null
  status: BackendPetStatus
  avatarUrl?: string | null
  createdAt: string
  updatedAt: string
}

export type CreatePetInput = {
  name: string
  species: string
  breed?: string
  gender?: string
  birthday?: string
  arrivalDate?: string
  memorialDate?: string
  status?: BackendPetStatus
  avatarUrl?: string
}

export type UpdatePetInput = Partial<CreatePetInput>

export type UploadedFileMeta = {
  id: string
  url: string
  originalName: string
  filename: string
  mimeType: string
  size: number
  storageType: string
}

export type BackendTimelineEvent = {
  id: string
  petId: string
  title: string
  date: string
  note?: string | null
  status: BackendPetStatus
  imageUrl: string
  uploadedFileId?: string | null
  clientRequestId?: string | null
  createdAt: string
  updatedAt: string
}

export type CreateTimelineEventInput = {
  title: string
  date: string
  note?: string
  status: BackendPetStatus
  uploadedFileId: string
  clientRequestId: string
}

export type UpdateTimelineEventInput = Partial<
  Omit<CreateTimelineEventInput, 'clientRequestId'>
>
