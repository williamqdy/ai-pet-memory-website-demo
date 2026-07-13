const fallbackApiBaseUrl = 'http://localhost:3000/api'

export const getApiBaseUrl = () => {
  const envBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined
  return (envBaseUrl || fallbackApiBaseUrl).replace(/\/+$/, '')
}

export const ACCESS_TOKEN_STORAGE_KEY = 'pet_memory_access_token'
export const CURRENT_PET_ID_STORAGE_KEY = 'pet_memory_current_pet_id'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export const getAccessToken = () => {
  if (typeof window === 'undefined') {
    return ''
  }

  return window.localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY) || ''
}

export const setAccessToken = (token: string) => {
  window.localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, token)
}

export const clearAccessToken = () => {
  window.localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY)
}

export const getCurrentPetId = () => {
  if (typeof window === 'undefined') {
    return ''
  }

  return window.localStorage.getItem(CURRENT_PET_ID_STORAGE_KEY) || ''
}

export const setCurrentPetId = (id: string) => {
  window.localStorage.setItem(CURRENT_PET_ID_STORAGE_KEY, id)
}

export const clearCurrentPetId = () => {
  window.localStorage.removeItem(CURRENT_PET_ID_STORAGE_KEY)
}

type ApiRequestOptions = Omit<RequestInit, 'body'> & {
  body?: unknown
}

const getErrorMessage = (payload: unknown, fallback: string) => {
  if (
    payload &&
    typeof payload === 'object' &&
    'message' in payload
  ) {
    const message = (payload as { message?: unknown }).message

    if (Array.isArray(message)) {
      return message.filter(Boolean).join('；') || fallback
    }

    if (typeof message === 'string' && message.trim()) {
      return message
    }
  }

  return fallback
}

export const apiRequest = async <T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> => {
  const headers = new Headers(options.headers)
  const token = getAccessToken()

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const hasBody = options.body !== undefined

  if (hasBody && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    body: hasBody ? JSON.stringify(options.body) : undefined,
    headers,
  })
  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(payload, '请求失败，请稍后再试'),
      response.status,
    )
  }

  return payload as T
}

export const apiFormRequest = async <T>(
  path: string,
  formData: FormData,
  options: Omit<RequestInit, 'body'> = {},
): Promise<T> => {
  const headers = new Headers(options.headers)
  const token = getAccessToken()

  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    body: formData,
    headers,
  })
  const contentType = response.headers.get('content-type') || ''
  const payload = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : null

  if (!response.ok) {
    throw new ApiError(
      getErrorMessage(payload, '请求失败，请稍后再试'),
      response.status,
    )
  }

  return payload as T
}
