import { apiRequest, clearAccessToken, clearCurrentPetId } from './httpClient'
import type { ApiResponse, AuthResponse, AuthUser } from '../types/api'

type RegisterInput = {
  email: string
  password: string
  name?: string
}

type LoginInput = {
  email: string
  password: string
}

export const register = (input: RegisterInput) =>
  apiRequest<ApiResponse<AuthResponse>>('/auth/register', {
    body: input,
    method: 'POST',
  })

export const login = (input: LoginInput) =>
  apiRequest<ApiResponse<AuthResponse>>('/auth/login', {
    body: input,
    method: 'POST',
  })

export const me = () =>
  apiRequest<ApiResponse<{ user: AuthUser }>>('/auth/me')

export const logout = () => {
  clearAccessToken()
  clearCurrentPetId()
}
