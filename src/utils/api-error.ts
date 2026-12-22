import axios from 'axios'
import { AUTH_ROUTES, HTTP_STATUS } from '../constants/api'
import type {
	ApiErrorResponse,
	FieldErrors,
	ParsedApiError,
} from '../types/api'

const FIELD_ERROR_TRANSLATIONS: Record<string, string> = {
	'Email is required': 'O e-mail é obrigatório.',
	'Invalid email address': 'Informe um endereço de e-mail válido.',
	'Name is required': 'O nome é obrigatório.',
	'Name must be a string': 'O nome deve ser um texto válido.',
	'Name cannot be empty': 'O nome é obrigatório.',
	'Status must be a boolean': 'Informe um status válido.',
	'At least one field (name, email, or status) must be provided':
		'Informe ao menos um campo (nome, e-mail ou status) para atualizar.',
	'Password is required': 'A senha é obrigatória.',
	'Password must be at least 6 characters':
		'A senha deve ter pelo menos 6 caracteres.',
	'Invalid ID': 'Identificador inválido.',
}

const MIN_CHARS_REGEX = /at least (\d+) characters?/i

const DEFAULT_ERROR_MESSAGES = {
	BAD_REQUEST: 'Verifique os dados informados e tente novamente.',
	VALIDATION_FIELDS: 'Verifique os campos destacados e tente novamente.',
	EMPTY_UPDATE_PAYLOAD:
		'Informe ao menos um campo (nome, e-mail ou status) para atualizar.',
	INVALID_CREDENTIALS: 'E-mail ou senha inválidos.',
	SESSION_EXPIRED: 'Sua sessão expirou. Faça login novamente.',
	FORBIDDEN: 'Você não tem permissão para realizar esta ação.',
	NOT_FOUND: 'Recurso não encontrado.',
	CUSTOMER_NOT_FOUND: 'Cliente não encontrado.',
	INVALID_ID: 'Identificador inválido.',
	USER_NOT_FOUND: 'Usuário não encontrado.',
	CONFLICT: 'Este e-mail já está cadastrado.',
	RATE_LIMITED:
		'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.',
	NETWORK:
		'Não foi possível conectar ao servidor. Verifique sua conexão e tente novamente.',
	UNEXPECTED: 'Ocorreu um erro inesperado. Tente novamente.',
} as const

function translateFieldMessage(message: string): string {
	const directMatch = FIELD_ERROR_TRANSLATIONS[message]

	if (directMatch) {
		return directMatch
	}

	const minCharsMatch = message.match(MIN_CHARS_REGEX)

	if (minCharsMatch) {
		return `Deve ter pelo menos ${minCharsMatch[1]} caracteres.`
	}

	return message
}

export function extractFieldErrors(
	data: ApiErrorResponse | undefined,
): FieldErrors {
	if (!data?.errors) {
		return {}
	}

	const fieldErrors: FieldErrors = {}

	if (Array.isArray(data.errors)) {
		for (const item of data.errors) {
			if (
				item &&
				typeof item.field === 'string' &&
				typeof item.message === 'string' &&
				item.field.length > 0 &&
				!(item.field in fieldErrors)
			) {
				fieldErrors[item.field] = translateFieldMessage(item.message)
			}
		}
	}

	return fieldErrors
}

export interface ApiErrorContext {
	route?: string
}

export function parseApiError(
	error: unknown,
	context?: ApiErrorContext,
): ParsedApiError {
	if (!axios.isAxiosError<ApiErrorResponse>(error)) {
		return {
			status: null,
			message: DEFAULT_ERROR_MESSAGES.UNEXPECTED,
			rawMessage: error instanceof Error ? error.message : null,
			fieldErrors: {},
			isInvalidCredentials: false,
			isSessionExpired: false,
			isForbidden: false,
			isConflict: false,
			isRateLimited: false,
			isNetworkError: false,
		}
	}

	if (!error.response) {
		return {
			status: null,
			message: DEFAULT_ERROR_MESSAGES.NETWORK,
			rawMessage: error.message || null,
			fieldErrors: {},
			isInvalidCredentials: false,
			isSessionExpired: false,
			isForbidden: false,
			isConflict: false,
			isRateLimited: false,
			isNetworkError: true,
		}
	}

	const { status, data } = error.response
	const rawMessage = typeof data?.message === 'string' ? data.message : null
	const requestUrl = context?.route ?? error.config?.url ?? ''
	const fieldErrors = extractFieldErrors(data)
	const hasFieldErrors = Object.keys(fieldErrors).length > 0

	if (status === HTTP_STATUS.BAD_REQUEST) {
		const message = hasFieldErrors
			? DEFAULT_ERROR_MESSAGES.VALIDATION_FIELDS
			: rawMessage === 'Invalid ID'
				? DEFAULT_ERROR_MESSAGES.INVALID_ID
				: rawMessage ===
						'At least one field (name, email, or status) must be provided'
					? DEFAULT_ERROR_MESSAGES.EMPTY_UPDATE_PAYLOAD
					: DEFAULT_ERROR_MESSAGES.BAD_REQUEST

		return {
			status,
			message,
			rawMessage,
			fieldErrors,
			isInvalidCredentials: false,
			isSessionExpired: false,
			isForbidden: false,
			isConflict: false,
			isRateLimited: false,
			isNetworkError: false,
		}
	}

	if (status === HTTP_STATUS.UNAUTHORIZED) {
		const isLoginRoute = requestUrl.includes(AUTH_ROUTES.LOGIN)
		const isInvalidCredentials = isLoginRoute
		const isSessionExpired = !isLoginRoute

		return {
			status,
			message: isInvalidCredentials
				? DEFAULT_ERROR_MESSAGES.INVALID_CREDENTIALS
				: DEFAULT_ERROR_MESSAGES.SESSION_EXPIRED,
			rawMessage,
			fieldErrors: {},
			isInvalidCredentials,
			isSessionExpired,
			isForbidden: false,
			isConflict: false,
			isRateLimited: false,
			isNetworkError: false,
		}
	}

	if (status === HTTP_STATUS.FORBIDDEN) {
		return {
			status,
			message: DEFAULT_ERROR_MESSAGES.FORBIDDEN,
			rawMessage,
			fieldErrors: {},
			isInvalidCredentials: false,
			isSessionExpired: false,
			isForbidden: true,
			isConflict: false,
			isRateLimited: false,
			isNetworkError: false,
		}
	}

	if (status === HTTP_STATUS.NOT_FOUND) {
		let message: string = DEFAULT_ERROR_MESSAGES.NOT_FOUND

		if (rawMessage === 'Customer not found') {
			message = DEFAULT_ERROR_MESSAGES.CUSTOMER_NOT_FOUND
		} else if (rawMessage === 'Invalid ID') {
			message = DEFAULT_ERROR_MESSAGES.INVALID_ID
		} else if (rawMessage === 'Invalid user data') {
			message = DEFAULT_ERROR_MESSAGES.USER_NOT_FOUND
		}

		return {
			status,
			message,
			rawMessage,
			fieldErrors: {},
			isInvalidCredentials: false,
			isSessionExpired: false,
			isForbidden: false,
			isConflict: false,
			isRateLimited: false,
			isNetworkError: false,
		}
	}

	if (status === HTTP_STATUS.CONFLICT) {
		return {
			status,
			message: DEFAULT_ERROR_MESSAGES.CONFLICT,
			rawMessage,
			fieldErrors: {},
			isInvalidCredentials: false,
			isSessionExpired: false,
			isForbidden: false,
			isConflict: true,
			isRateLimited: false,
			isNetworkError: false,
		}
	}

	if (status === HTTP_STATUS.TOO_MANY_REQUESTS) {
		return {
			status,
			message: DEFAULT_ERROR_MESSAGES.RATE_LIMITED,
			rawMessage,
			fieldErrors: {},
			isInvalidCredentials: false,
			isSessionExpired: false,
			isForbidden: false,
			isConflict: false,
			isRateLimited: true,
			isNetworkError: false,
		}
	}

	return {
		status,
		message: DEFAULT_ERROR_MESSAGES.UNEXPECTED,
		rawMessage,
		fieldErrors,
		isInvalidCredentials: false,
		isSessionExpired: false,
		isForbidden: false,
		isConflict: false,
		isRateLimited: false,
		isNetworkError: false,
	}
}

export function getApiErrorMessage(
	error: unknown,
	context?: ApiErrorContext,
): string {
	return parseApiError(error, context).message
}
