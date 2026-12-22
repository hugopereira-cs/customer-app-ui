import type { CyHttpMessages } from 'cypress/types/net-stubbing'

export type MockUserRole = 'USER' | 'ADMIN'

export interface MockAuthUser {
	id: string
	name: string
	email: string
	role: MockUserRole
}

export interface MockUserProfile extends MockAuthUser {
	created_at: string | null
}

export interface MockCustomer {
	id: string
	name: string
	email: string
	status: boolean
	userId?: string | null
	created_at: string | null
	updated_at: string | null
}

export const API_ENDPOINTS = {
	ANY: '**/api/**',
	REGISTER: '**/api/auth/register',
	LOGIN: '**/api/auth/login',
	REFRESH: '**/api/auth/refresh',
	LOGOUT: '**/api/auth/logout',
	ME: '**/api/auth/me',
	CUSTOMERS: '**/api/customers',
	CUSTOMER_BY_ID: '**/api/customers/*',
} as const

export const DEFAULT_ORIGIN = 'http://localhost:5173'

export const MOCK_ACCESS_TOKEN = 'mock-jwt-access-token-initial'
export const MOCK_REFRESHED_ACCESS_TOKEN = 'mock-jwt-access-token-refreshed'

export const MOCK_ADMIN_USER: MockAuthUser = {
	id: '65f1a2b3c4d5e6f708192a01',
	name: 'Ana Administradora',
	email: 'ana.admin@empresa.com',
	role: 'ADMIN',
}

export const MOCK_STANDARD_USER: MockAuthUser = {
	id: '65f1a2b3c4d5e6f708192a02',
	name: 'Bruno Operador',
	email: 'bruno.user@empresa.com',
	role: 'USER',
}

export const INITIAL_MOCK_CUSTOMERS: readonly MockCustomer[] = [
	{
		id: '65f1a2b3c4d5e6f708192b01',
		name: 'Carla Mendes',
		email: 'carla.mendes@acme.com',
		status: true,
		userId: MOCK_STANDARD_USER.id,
		created_at: '2026-03-10T14:30:00.000Z',
		updated_at: '2026-03-12T16:45:00.000Z',
	},
	{
		id: '65f1a2b3c4d5e6f708192b02',
		name: 'Diego Ferreira',
		email: 'diego.ferreira@globex.com',
		status: false,
		userId: MOCK_STANDARD_USER.id,
		created_at: '2026-02-18T11:15:00.000Z',
		updated_at: '2026-03-01T15:20:00.000Z',
	},
	{
		id: '65f1a2b3c4d5e6f708192b03',
		name: 'Fernanda Costa',
		email: 'fernanda.costa@initech.com',
		status: true,
		userId: MOCK_ADMIN_USER.id,
		created_at: '2026-01-25T13:00:00.000Z',
		updated_at: '2026-02-20T18:10:00.000Z',
	},
]

const PT_BR_DATE_TIME_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
	dateStyle: 'short',
	timeStyle: 'short',
})

export function buildCorsHeaders(
	req: CyHttpMessages.IncomingHttpRequest,
): Record<string, string> {
	const originHeader = req.headers.origin
	const origin =
		typeof originHeader === 'string' && originHeader.length > 0
			? originHeader
			: DEFAULT_ORIGIN

	return {
		'access-control-allow-origin': origin,
		'access-control-allow-credentials': 'true',
		'access-control-allow-methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
		'access-control-allow-headers': 'Content-Type,Authorization',
	}
}

export function replyJson(
	req: CyHttpMessages.IncomingHttpRequest,
	statusCode: number,
	body: unknown,
): void {
	req.reply({
		statusCode,
		headers: {
			...buildCorsHeaders(req),
			'content-type': 'application/json; charset=utf-8',
		},
		body: JSON.stringify(body),
	})
}

export function cloneInitialCustomers(): MockCustomer[] {
	return INITIAL_MOCK_CUSTOMERS.map((customer) => ({ ...customer }))
}

export function formatExpectedPtBrDate(isoDate: string): string {
	return PT_BR_DATE_TIME_FORMATTER.format(new Date(isoDate))
}

export function interceptUnauthenticatedBoot(alias = 'refreshBoot'): void {
	cy.intercept('POST', API_ENDPOINTS.REFRESH, (req) => {
		replyJson(req, 401, { message: 'Token is missing' })
	}).as(alias)
}

export interface AuthenticatedSessionOptions {
	user?: MockAuthUser
	accessToken?: string
	customers?: MockCustomer[]
	refreshAlias?: string
	customersAlias?: string
}

export function interceptAuthenticatedSession(
	options: AuthenticatedSessionOptions = {},
): void {
	const user = options.user ?? MOCK_ADMIN_USER
	const accessToken = options.accessToken ?? MOCK_ACCESS_TOKEN
	const customers = options.customers ?? cloneInitialCustomers()
	const refreshAlias = options.refreshAlias ?? 'refreshSession'
	const customersAlias = options.customersAlias ?? 'listCustomers'

	cy.intercept('POST', API_ENDPOINTS.REFRESH, (req) => {
		replyJson(req, 200, {
			accessToken,
			user,
		})
	}).as(refreshAlias)

	cy.intercept('GET', API_ENDPOINTS.CUSTOMERS, (req) => {
		replyJson(req, 200, customers)
	}).as(customersAlias)
}
