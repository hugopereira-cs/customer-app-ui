import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'
import {
	API_BASE_URL,
	AUTH_INTERCEPTOR_BYPASS_ROUTES,
	AUTH_ROUTES,
	COLD_START_DELAY_MS,
	HTTP_STATUS,
} from '../constants/api'
import type { AuthResponse } from '../types/auth'

interface ExtendedRequestConfig extends InternalAxiosRequestConfig {
	_retry?: boolean
	_coldStartId?: number
}

export interface ApiClientHandlers {
	onColdStartChange?: (isColdStarting: boolean) => void
	onSessionExpired?: () => void
	onForbidden?: () => void
	onTokenRefreshed?: (auth: AuthResponse) => void
}

let accessToken: string | null = null
let refreshPromise: Promise<AuthResponse | null> | null = null
let apiClientHandlers: ApiClientHandlers = {}

let nextRequestId = 0
const pendingColdStartTimers = new Map<number, ReturnType<typeof setTimeout>>()
const slowRequestIds = new Set<number>()
let isColdStarting = false

function updateColdStartState(): void {
	const nextState = slowRequestIds.size > 0

	if (nextState !== isColdStarting) {
		isColdStarting = nextState
		apiClientHandlers.onColdStartChange?.(isColdStarting)
	}
}

function trackRequestStart(config: ExtendedRequestConfig): void {
	const requestId = ++nextRequestId
	config._coldStartId = requestId

	const timer = setTimeout(() => {
		pendingColdStartTimers.delete(requestId)
		slowRequestIds.add(requestId)
		updateColdStartState()
	}, COLD_START_DELAY_MS)

	pendingColdStartTimers.set(requestId, timer)
}

function trackRequestEnd(config?: ExtendedRequestConfig): void {
	const requestId = config?._coldStartId

	if (requestId === undefined) {
		return
	}

	const timer = pendingColdStartTimers.get(requestId)

	if (timer !== undefined) {
		clearTimeout(timer)
		pendingColdStartTimers.delete(requestId)
	}

	if (slowRequestIds.delete(requestId)) {
		updateColdStartState()
	}
}

export function getAccessToken(): string | null {
	return accessToken
}

export function setAccessToken(token: string | null): void {
	accessToken = token
}

export function clearAccessToken(): void {
	accessToken = null
}

export function setApiClientHandlers(handlers: ApiClientHandlers): void {
	apiClientHandlers = handlers
	handlers.onColdStartChange?.(isColdStarting)
}

export function resetApiClientHandlers(): void {
	apiClientHandlers = {}
}

export function isAuthBypassRoute(url?: string): boolean {
	if (!url) {
		return false
	}

	const normalizedPath = url.split('?')[0]

	return AUTH_INTERCEPTOR_BYPASS_ROUTES.some(
		(route) => normalizedPath === route || normalizedPath.endsWith(route),
	)
}

export const apiClient = axios.create({
	baseURL: API_BASE_URL,
	withCredentials: true,
	headers: {
		'Content-Type': 'application/json',
	},
})

export async function refreshSessionSingleFlight(): Promise<AuthResponse | null> {
	if (refreshPromise) {
		return refreshPromise
	}

	refreshPromise = apiClient
		.post<AuthResponse>(AUTH_ROUTES.REFRESH)
		.then((response) => {
			const authData = response.data
			setAccessToken(authData.accessToken)
			apiClientHandlers.onTokenRefreshed?.(authData)
			return authData
		})
		.catch(() => {
			clearAccessToken()
			return null
		})
		.finally(() => {
			refreshPromise = null
		})

	return refreshPromise
}

apiClient.interceptors.request.use(
	(config) => {
		const extendedConfig = config as ExtendedRequestConfig
		trackRequestStart(extendedConfig)

		if (accessToken && !isAuthBypassRoute(extendedConfig.url)) {
			extendedConfig.headers.Authorization = `Bearer ${accessToken}`
		}

		return extendedConfig
	},
	(error: unknown) => Promise.reject(error),
)

apiClient.interceptors.response.use(
	(response) => {
		trackRequestEnd(response.config as ExtendedRequestConfig)
		return response
	},
	async (error: AxiosError) => {
		const originalRequest = error.config as ExtendedRequestConfig | undefined
		trackRequestEnd(originalRequest)

		const status = error.response?.status

		if (
			status === HTTP_STATUS.UNAUTHORIZED &&
			originalRequest &&
			!originalRequest._retry &&
			!isAuthBypassRoute(originalRequest.url)
		) {
			originalRequest._retry = true

			const refreshedAuth = await refreshSessionSingleFlight()

			if (refreshedAuth?.accessToken) {
				originalRequest.headers.Authorization = `Bearer ${refreshedAuth.accessToken}`
				return apiClient(originalRequest)
			}

			clearAccessToken()
			apiClientHandlers.onSessionExpired?.()
			return Promise.reject(error)
		}

		if (
			status === HTTP_STATUS.FORBIDDEN &&
			!isAuthBypassRoute(originalRequest?.url)
		) {
			apiClientHandlers.onForbidden?.()
		}

		return Promise.reject(error)
	},
)
