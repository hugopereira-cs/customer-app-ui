import { createContext } from 'react'
import type {
	AuthResponse,
	LoginInput,
	RegisterInput,
	RegisterResponse,
	User,
} from '../types/auth'

export interface AuthContextValue {
	user: User | null
	isAuthenticated: boolean
	isBootstrapping: boolean
	isColdStarting: boolean
	login: (input: LoginInput) => Promise<AuthResponse>
	register: (input: RegisterInput) => Promise<RegisterResponse>
	logout: () => Promise<void>
	refreshProfile: () => Promise<User>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
