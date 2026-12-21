import type { USER_ROLES } from '../constants/roles'

export type UserRole = (typeof USER_ROLES)[keyof typeof USER_ROLES]

export interface User {
	id: string
	name: string
	email: string
	role: UserRole
	created_at?: string | null
}

export interface AuthResponse {
	accessToken: string
	user: User
}

export interface LoginInput {
	email: string
	password: string
}

export interface RegisterInput {
	name: string
	email: string
	password: string
}

export interface RegisterResponse {
	id: string
	name: string
	email: string
	role: UserRole
	created_at: string | null
}

export interface LogoutResponse {
	message: string
}
