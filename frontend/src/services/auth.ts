import type { AuthPayload, DataEnvelope, User } from '../types/api'
import { apiRequest } from './apiClient'

export interface RegisterInput {
  name: string
  email: string
  password: string
  password_confirmation: string
}

export function register(input: RegisterInput) {
  return apiRequest<DataEnvelope<AuthPayload>>('POST', '/register', { body: input })
}

export function login(email: string, password: string) {
  return apiRequest<DataEnvelope<AuthPayload>>('POST', '/login', { body: { email, password } })
}

export function logout() {
  return apiRequest<void>('POST', '/logout')
}

export function getCurrentUser(signal?: AbortSignal) {
  return apiRequest<DataEnvelope<User>>('GET', '/user', { signal })
}
