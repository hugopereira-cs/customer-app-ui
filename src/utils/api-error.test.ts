import {
	AxiosError,
	AxiosHeaders,
	type InternalAxiosRequestConfig,
} from 'axios'
import { describe, expect, it } from 'vitest'
import { AUTH_ROUTES } from '../constants/api'
import type { ApiErrorResponse } from '../types/api'
import {
	extractFieldErrors,
	getApiErrorMessage,
	parseApiError,
} from './api-error'

function createAxiosError(
	status: number,
	data: ApiErrorResponse,
	url = '/customers',
): AxiosError<ApiErrorResponse> {
	const config: InternalAxiosRequestConfig = {
		url,
		headers: new AxiosHeaders(),
	}

	return new AxiosError<ApiErrorResponse>(
		`Request failed with status code ${status}`,
		AxiosError.ERR_BAD_REQUEST,
		config,
		null,
		{
			data,
			status,
			statusText: 'Error',
			headers: {},
			config,
		},
	)
}

describe('api-error', () => {
	describe('extractFieldErrors', () => {
		it('converte o array errors da API para FieldErrors traduzindo mensagens conhecidas', () => {
			const fieldErrors = extractFieldErrors({
				message: 'Validation failed',
				errors: [
					{ field: 'email', message: 'Invalid email address' },
					{ field: 'email', message: 'Duplicate error ignored' },
					{
						field: 'password',
						message: 'Password must be at least 6 characters',
					},
					{ field: 'name', message: 'Name is required' },
				],
			})

			expect(fieldErrors).toEqual({
				email: 'Informe um endereço de e-mail válido.',
				password: 'A senha deve ter pelo menos 6 caracteres.',
				name: 'O nome é obrigatório.',
			})
		})

		it('traduz mensagens de validação da atualização parcial de cliente', () => {
			const fieldErrors = extractFieldErrors({
				message: 'Validation failed',
				errors: [
					{ field: 'name', message: 'Name cannot be empty' },
					{ field: 'status', message: 'Status must be a boolean' },
				],
			})

			expect(fieldErrors).toEqual({
				name: 'O nome é obrigatório.',
				status: 'Informe um status válido.',
			})
		})

		it('retorna objeto vazio quando não há errors no payload', () => {
			expect(extractFieldErrors(undefined)).toEqual({})
			expect(extractFieldErrors({ message: 'Bad Request' })).toEqual({})
		})
	})

	describe('parseApiError', () => {
		it('mapeia erro 400 com erros por campo', () => {
			const error = createAxiosError(400, {
				message: 'Validation error',
				errors: [{ field: 'email', message: 'Email is required' }],
			})

			const parsed = parseApiError(error)

			expect(parsed.status).toBe(400)
			expect(parsed.message).toBe(
				'Verifique os campos destacados e tente novamente.',
			)
			expect(parsed.fieldErrors).toEqual({
				email: 'O e-mail é obrigatório.',
			})
		})

		it('mapeia erro 400 sem array errors com Invalid ID', () => {
			const error = createAxiosError(400, { message: 'Invalid ID' })
			const parsed = parseApiError(error)

			expect(parsed.status).toBe(400)
			expect(parsed.message).toBe('Identificador inválido.')
		})

		it('mapeia erro 400 quando nenhum campo é enviado no PATCH', () => {
			const error = createAxiosError(400, {
				message: 'At least one field (name, email, or status) must be provided',
			})
			const parsed = parseApiError(error)

			expect(parsed.status).toBe(400)
			expect(parsed.message).toBe(
				'Informe ao menos um campo (nome, e-mail ou status) para atualizar.',
			)
		})

		it('distingue 401 de credenciais inválidas em /auth/login', () => {
			const error = createAxiosError(
				401,
				{ message: 'Invalid credentials' },
				AUTH_ROUTES.LOGIN,
			)

			const parsed = parseApiError(error)

			expect(parsed.status).toBe(401)
			expect(parsed.isInvalidCredentials).toBe(true)
			expect(parsed.isSessionExpired).toBe(false)
			expect(parsed.message).toBe('E-mail ou senha inválidos.')
		})

		it('trata 401 com Invalid credentials em /auth/refresh como sessão expirada', () => {
			const error = createAxiosError(
				401,
				{ message: 'Invalid credentials' },
				AUTH_ROUTES.REFRESH,
			)

			const parsed = parseApiError(error)

			expect(parsed.status).toBe(401)
			expect(parsed.isInvalidCredentials).toBe(false)
			expect(parsed.isSessionExpired).toBe(true)
			expect(parsed.message).toBe('Sua sessão expirou. Faça login novamente.')
		})

		it('trata 401 com Token is expired em rotas protegidas como sessão expirada', () => {
			const error = createAxiosError(401, { message: 'Token is expired' })
			const parsed = parseApiError(error)

			expect(parsed.isSessionExpired).toBe(true)
			expect(parsed.isInvalidCredentials).toBe(false)
			expect(parsed.message).toBe('Sua sessão expirou. Faça login novamente.')
		})

		it('mapeia 403 como permissão insuficiente', () => {
			const error = createAxiosError(403, {
				message: 'Insufficient permissions',
			})
			const parsed = parseApiError(error)

			expect(parsed.isForbidden).toBe(true)
			expect(parsed.message).toBe(
				'Você não tem permissão para realizar esta ação.',
			)
		})

		it('mapeia mensagens específicas de 404 da API', () => {
			expect(
				getApiErrorMessage(
					createAxiosError(404, { message: 'Customer not found' }),
				),
			).toBe('Cliente não encontrado.')
			expect(
				getApiErrorMessage(createAxiosError(404, { message: 'Invalid ID' })),
			).toBe('Identificador inválido.')
			expect(
				getApiErrorMessage(
					createAxiosError(404, { message: 'Invalid user data' }),
				),
			).toBe('Usuário não encontrado.')
		})

		it('mapeia 409 como conflito de e-mail já cadastrado', () => {
			const error = createAxiosError(
				409,
				{ message: 'Email already exists' },
				AUTH_ROUTES.REGISTER,
			)
			const parsed = parseApiError(error)

			expect(parsed.isConflict).toBe(true)
			expect(parsed.message).toBe('Este e-mail já está cadastrado.')
		})

		it('mapeia 429 como limite de tentativas atingido', () => {
			const error = createAxiosError(429, {
				message: 'Too many requests, please try again later',
			})
			const parsed = parseApiError(error)

			expect(parsed.isRateLimited).toBe(true)
			expect(parsed.message).toBe(
				'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.',
			)
		})

		it('mapeia erro de rede quando não há response HTTP', () => {
			const networkError = new AxiosError(
				'Network Error',
				AxiosError.ERR_NETWORK,
				{
					url: '/customers',
					headers: new AxiosHeaders(),
				},
			)
			const parsed = parseApiError(networkError)

			expect(parsed.isNetworkError).toBe(true)
			expect(parsed.status).toBeNull()
			expect(parsed.message).toBe(
				'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
			)
		})

		it('retorna erro genérico para exceções fora do Axios', () => {
			const parsed = parseApiError(new Error('Boom'))

			expect(parsed.status).toBeNull()
			expect(parsed.rawMessage).toBe('Boom')
			expect(parsed.message).toBe(
				'Ocorreu um erro inesperado. Tente novamente.',
			)
		})
	})
})
