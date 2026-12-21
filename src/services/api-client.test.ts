import {
	AxiosError,
	type AxiosResponse,
	type InternalAxiosRequestConfig,
} from 'axios'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AUTH_ROUTES, COLD_START_DELAY_MS } from '../constants/api'
import type { AuthResponse } from '../types/auth'
import {
	apiClient,
	clearAccessToken,
	getAccessToken,
	isAuthBypassRoute,
	resetApiClientHandlers,
	setAccessToken,
	setApiClientHandlers,
} from './api-client'

function createResponse<T>(
	config: InternalAxiosRequestConfig,
	data: T,
	status = 200,
): AxiosResponse<T> {
	return {
		data,
		status,
		statusText: 'OK',
		headers: {},
		config,
	}
}

function createRejectedResponse(
	config: InternalAxiosRequestConfig,
	status: number,
	message: string,
): AxiosError {
	return new AxiosError(
		`Request failed with status code ${status}`,
		AxiosError.ERR_BAD_REQUEST,
		config,
		null,
		{
			data: { message },
			status,
			statusText: 'Error',
			headers: {},
			config,
		},
	)
}

describe('api-client', () => {
	const originalAdapter = apiClient.defaults.adapter

	beforeEach(() => {
		clearAccessToken()
		resetApiClientHandlers()
		window.localStorage.clear()
		window.sessionStorage.clear()
	})

	afterEach(() => {
		apiClient.defaults.adapter = originalAdapter
		clearAccessToken()
		resetApiClientHandlers()
		vi.useRealTimers()
	})

	it('identifica corretamente as rotas que ignoram o interceptor de refresh', () => {
		expect(isAuthBypassRoute(AUTH_ROUTES.LOGIN)).toBe(true)
		expect(isAuthBypassRoute(AUTH_ROUTES.REGISTER)).toBe(true)
		expect(isAuthBypassRoute(AUTH_ROUTES.REFRESH)).toBe(true)
		expect(isAuthBypassRoute(AUTH_ROUTES.LOGOUT)).toBe(true)
		expect(isAuthBypassRoute('/api/auth/login?from=register')).toBe(true)

		expect(isAuthBypassRoute(AUTH_ROUTES.ME)).toBe(false)
		expect(isAuthBypassRoute('/customers')).toBe(false)
		expect(isAuthBypassRoute(undefined)).toBe(false)
	})

	it('injeta Bearer em rotas protegidas mantendo o token apenas em memória e omite em rotas de auth', async () => {
		const capturedHeaders: Record<string, string | undefined> = {}

		apiClient.defaults.adapter = async (config) => {
			capturedHeaders[config.url ?? 'unknown'] = config.headers.Authorization as
				| string
				| undefined
			return createResponse(config, { ok: true })
		}

		setAccessToken('memory-only-token')

		await apiClient.get('/customers')
		await apiClient.post(AUTH_ROUTES.LOGIN, {
			email: 'user@example.com',
			password: 'secret',
		})

		expect(apiClient.defaults.withCredentials).toBe(true)
		expect(capturedHeaders['/customers']).toBe('Bearer memory-only-token')
		expect(capturedHeaders[AUTH_ROUTES.LOGIN]).toBeUndefined()
		expect(window.localStorage.length).toBe(0)
		expect(window.sessionStorage.length).toBe(0)
	})

	it('usa trava single-flight para renovar apenas uma vez em múltiplos 401 concorrentes', async () => {
		const refreshedAuth: AuthResponse = {
			accessToken: 'fresh-access-token',
			user: {
				id: 'user-1',
				name: 'Admin',
				email: 'admin@example.com',
				role: 'ADMIN',
			},
		}

		let refreshCalls = 0
		const onTokenRefreshed = vi.fn()
		setApiClientHandlers({ onTokenRefreshed })
		setAccessToken('expired-access-token')

		apiClient.defaults.adapter = async (config) => {
			if (config.url === AUTH_ROUTES.REFRESH) {
				refreshCalls += 1
				await new Promise((resolve) => setTimeout(resolve, 10))
				return createResponse(config, refreshedAuth)
			}

			if (config.headers.Authorization !== 'Bearer fresh-access-token') {
				throw createRejectedResponse(config, 401, 'Token is expired')
			}

			if (config.url === '/customers') {
				return createResponse(config, [{ id: 'c1', name: 'Cliente 1' }])
			}

			return createResponse(config, refreshedAuth.user)
		}

		const [customersResponse, meResponse] = await Promise.all([
			apiClient.get('/customers'),
			apiClient.get(AUTH_ROUTES.ME),
		])

		expect(refreshCalls).toBe(1)
		expect(getAccessToken()).toBe('fresh-access-token')
		expect(onTokenRefreshed).toHaveBeenCalledTimes(1)
		expect(onTokenRefreshed).toHaveBeenCalledWith(refreshedAuth)
		expect(customersResponse.data).toEqual([{ id: 'c1', name: 'Cliente 1' }])
		expect(meResponse.data).toEqual(refreshedAuth.user)
	})

	it('limpa o token e aciona onSessionExpired quando o refresh falha', async () => {
		const onSessionExpired = vi.fn()
		setApiClientHandlers({ onSessionExpired })
		setAccessToken('expired-access-token')

		apiClient.defaults.adapter = async (config) => {
			if (config.url === AUTH_ROUTES.REFRESH) {
				throw createRejectedResponse(config, 401, 'Token is invalid')
			}

			throw createRejectedResponse(config, 401, 'Token is expired')
		}

		await expect(apiClient.get('/customers')).rejects.toBeInstanceOf(AxiosError)

		expect(getAccessToken()).toBeNull()
		expect(onSessionExpired).toHaveBeenCalledTimes(1)
	})

	it('não dispara refresh nem onSessionExpired em 401 vindo de /auth/login', async () => {
		let refreshCalls = 0
		const onSessionExpired = vi.fn()
		setApiClientHandlers({ onSessionExpired })

		apiClient.defaults.adapter = async (config) => {
			if (config.url === AUTH_ROUTES.REFRESH) {
				refreshCalls += 1
				return createResponse(config, {})
			}

			throw createRejectedResponse(config, 401, 'Invalid credentials')
		}

		await expect(
			apiClient.post(AUTH_ROUTES.LOGIN, {
				email: 'user@example.com',
				password: 'wrong',
			}),
		).rejects.toBeInstanceOf(AxiosError)

		expect(refreshCalls).toBe(0)
		expect(onSessionExpired).not.toHaveBeenCalled()
	})

	it('aciona onForbidden em respostas 403 de rotas protegidas', async () => {
		const onForbidden = vi.fn()
		setApiClientHandlers({ onForbidden })
		setAccessToken('valid-user-token')

		apiClient.defaults.adapter = async (config) => {
			throw createRejectedResponse(config, 403, 'Insufficient permissions')
		}

		await expect(apiClient.delete('/customers/123')).rejects.toBeInstanceOf(
			AxiosError,
		)

		expect(onForbidden).toHaveBeenCalledTimes(1)
	})

	it('notifica cold start quando uma requisição excede COLD_START_DELAY_MS e encerra ao concluir', async () => {
		vi.useFakeTimers()

		const onColdStartChange = vi.fn()
		setApiClientHandlers({ onColdStartChange })
		onColdStartChange.mockClear()

		const deferred: {
			resolve: ((value: AxiosResponse) => void) | null
			config: InternalAxiosRequestConfig | null
		} = {
			resolve: null,
			config: null,
		}

		apiClient.defaults.adapter = (config) => {
			deferred.config = config
			return new Promise<AxiosResponse>((resolve) => {
				deferred.resolve = resolve
			})
		}

		const pendingRequest = apiClient.get('/customers')

		await vi.advanceTimersByTimeAsync(COLD_START_DELAY_MS - 1)
		expect(onColdStartChange).not.toHaveBeenCalledWith(true)

		await vi.advanceTimersByTimeAsync(1)
		expect(onColdStartChange).toHaveBeenCalledWith(true)

		expect(deferred.config).not.toBeNull()
		if (deferred.config && deferred.resolve) {
			deferred.resolve(createResponse(deferred.config, []))
		}
		await pendingRequest

		expect(onColdStartChange).toHaveBeenLastCalledWith(false)
	})
})
