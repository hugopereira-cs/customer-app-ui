const DEFAULT_API_BASE_URL = 'http://localhost:3333/api'

export const API_BASE_URL = (
	import.meta.env.VITE_API_URL?.trim() || DEFAULT_API_BASE_URL
).replace(/\/+$/, '')

export const COLD_START_DELAY_MS = 4000

export const AUTH_ROUTES = {
	REGISTER: '/auth/register',
	LOGIN: '/auth/login',
	REFRESH: '/auth/refresh',
	LOGOUT: '/auth/logout',
	ME: '/auth/me',
} as const

export const CUSTOMER_ROUTES = {
	BASE: '/customers',
	BY_ID: (id: string) => `/customers/${id}`,
} as const

export const AUTH_INTERCEPTOR_BYPASS_ROUTES: readonly string[] = [
	AUTH_ROUTES.LOGIN,
	AUTH_ROUTES.REGISTER,
	AUTH_ROUTES.REFRESH,
	AUTH_ROUTES.LOGOUT,
]

export const HTTP_STATUS = {
	BAD_REQUEST: 400,
	UNAUTHORIZED: 401,
	FORBIDDEN: 403,
	NOT_FOUND: 404,
	CONFLICT: 409,
	TOO_MANY_REQUESTS: 429,
} as const
