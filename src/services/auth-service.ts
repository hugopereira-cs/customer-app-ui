import { AUTH_ROUTES } from '../constants/api'
import type {
	AuthResponse,
	LoginInput,
	LogoutResponse,
	RegisterInput,
	RegisterResponse,
	User,
} from '../types/auth'
import {
	apiClient,
	clearAccessToken,
	refreshSessionSingleFlight,
	setAccessToken,
} from './api-client'

export const authService = {
	async register(input: RegisterInput): Promise<RegisterResponse> {
		const { data } = await apiClient.post<RegisterResponse>(
			AUTH_ROUTES.REGISTER,
			input,
		)
		return data
	},

	async login(input: LoginInput): Promise<AuthResponse> {
		const { data } = await apiClient.post<AuthResponse>(
			AUTH_ROUTES.LOGIN,
			input,
		)
		setAccessToken(data.accessToken)
		return data
	},

	async refresh(): Promise<AuthResponse | null> {
		return refreshSessionSingleFlight()
	},

	async logout(): Promise<LogoutResponse | null> {
		try {
			const { data } = await apiClient.post<LogoutResponse>(AUTH_ROUTES.LOGOUT)
			return data
		} finally {
			clearAccessToken()
		}
	},

	async me(): Promise<User> {
		const { data } = await apiClient.get<User>(AUTH_ROUTES.ME)
		return data
	},
}
