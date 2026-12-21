import { createContext } from 'react'
import type { RegisterInput } from '../services/auth'
import type { User } from '../types/api'

/** "loading" = we have a stored token and are checking it with GET /api/user. */
export type AuthStatus = 'loading' | 'authenticated' | 'guest'

export interface AuthContextValue {
  user: User | null
  status: AuthStatus
  login: (email: string, password: string) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
