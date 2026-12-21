import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AxiosError, AxiosHeaders } from 'axios'
import { MemoryRouter, Route, Routes } from 'react-router'
import { toast } from 'sonner'
import { describe, expect, it, vi } from 'vitest'
import { AUTH_ROUTES, HTTP_STATUS } from '../constants/api'
import {
	AuthContext,
	type AuthContextValue,
} from '../contexts/auth-context-instance'
import { LoginPage } from './login-page'

vi.mock('sonner', () => ({
	toast: {
		success: vi.fn(),
		error: vi.fn(),
		warning: vi.fn(),
		info: vi.fn(),
	},
}))

const MOCK_AUTH_RESPONSE = {
	accessToken: 'jwt-token',
	user: {
		id: '507f1f77bcf86cd799439011',
		name: 'Ana Silva',
		email: 'ana@empresa.com',
		role: 'USER' as const,
	},
}

function createAxiosError(
	status: number,
	data: Record<string, unknown>,
	url: string = AUTH_ROUTES.LOGIN,
): AxiosError {
	const headers = new AxiosHeaders()
	const config = { url, headers }

	return new AxiosError(
		'Request failed',
		AxiosError.ERR_BAD_REQUEST,
		config,
		null,
		{
			status,
			statusText: 'Error',
			headers,
			config,
			data,
		},
	)
}

function renderLoginPage(options?: {
	state?: Record<string, unknown>
	authOverrides?: Partial<AuthContextValue>
}) {
	const authValue: AuthContextValue = {
		user: null,
		isAuthenticated: false,
		isBootstrapping: false,
		isColdStarting: false,
		login: vi.fn().mockResolvedValue(MOCK_AUTH_RESPONSE),
		register: vi.fn(),
		logout: vi.fn(),
		refreshProfile: vi.fn(),
		...options?.authOverrides,
	}

	const initialEntry = options?.state
		? { pathname: '/login', state: options.state }
		: '/login'

	render(
		<AuthContext.Provider value={authValue}>
			<MemoryRouter initialEntries={[initialEntry]}>
				<Routes>
					<Route path="/login" element={<LoginPage />} />
					<Route path="/register" element={<div>Página de cadastro</div>} />
					<Route path="/" element={<div>Painel de clientes</div>} />
				</Routes>
			</MemoryRouter>
		</AuthContext.Provider>,
	)

	return { authValue }
}

describe('LoginPage', () => {
	it('validates required fields and email format with Zod before calling login', async () => {
		const user = userEvent.setup()
		const { authValue } = renderLoginPage()

		await user.click(screen.getByRole('button', { name: 'Entrar' }))

		expect(screen.getByText('O e-mail é obrigatório.')).toBeInTheDocument()
		expect(screen.getByText('A senha é obrigatória.')).toBeInTheDocument()
		expect(authValue.login).not.toHaveBeenCalled()

		await user.type(screen.getByLabelText(/e-mail/i), 'email-invalido')
		await user.type(screen.getByLabelText(/^senha/i), '123456')
		await user.click(screen.getByRole('button', { name: 'Entrar' }))

		expect(
			screen.getByText('Informe um endereço de e-mail válido.'),
		).toBeInTheDocument()
		expect(authValue.login).not.toHaveBeenCalled()
	})

	it('pre-fills email from location.state after registration', () => {
		renderLoginPage({
			state: { prefilledEmail: 'novo@empresa.com' },
		})

		expect(screen.getByLabelText(/e-mail/i)).toHaveValue('novo@empresa.com')
		expect(
			screen.getByText(/conta criada! seu e-mail já foi preenchido/i),
		).toBeInTheDocument()
	})

	it('logs in successfully, displays Sonner toast, and navigates to dashboard', async () => {
		const user = userEvent.setup()
		const { authValue } = renderLoginPage()

		await user.type(screen.getByLabelText(/e-mail/i), '  ANA@EMPRESA.COM  ')
		await user.type(screen.getByLabelText(/^senha/i), 'senha123')
		await user.click(screen.getByRole('button', { name: 'Entrar' }))

		expect(authValue.login).toHaveBeenCalledWith({
			email: 'ana@empresa.com',
			password: 'senha123',
		})
		expect(toast.success).toHaveBeenCalledWith('Login realizado com sucesso!')
		expect(await screen.findByText('Painel de clientes')).toBeInTheDocument()
	})

	it('handles 401 Invalid credentials with alert and error toast', async () => {
		const user = userEvent.setup()
		const loginMock = vi.fn().mockRejectedValue(
			createAxiosError(HTTP_STATUS.UNAUTHORIZED, {
				message: 'Invalid credentials',
			}),
		)
		renderLoginPage({ authOverrides: { login: loginMock } })

		await user.type(screen.getByLabelText(/e-mail/i), 'ana@empresa.com')
		await user.type(screen.getByLabelText(/^senha/i), 'errada')
		await user.click(screen.getByRole('button', { name: 'Entrar' }))

		expect(
			await screen.findByText('E-mail ou senha inválidos.'),
		).toBeInTheDocument()
		expect(toast.error).toHaveBeenCalledWith('E-mail ou senha inválidos.')
	})

	it('handles 429 rate limit with warning toast and alert', async () => {
		const user = userEvent.setup()
		const loginMock = vi.fn().mockRejectedValue(
			createAxiosError(HTTP_STATUS.TOO_MANY_REQUESTS, {
				message: 'Too many requests, please try again later',
			}),
		)
		renderLoginPage({ authOverrides: { login: loginMock } })

		await user.type(screen.getByLabelText(/e-mail/i), 'ana@empresa.com')
		await user.type(screen.getByLabelText(/^senha/i), 'senha123')
		await user.click(screen.getByRole('button', { name: 'Entrar' }))

		const rateLimitMessage =
			'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.'

		expect(await screen.findByText(rateLimitMessage)).toBeInTheDocument()
		expect(toast.warning).toHaveBeenCalledWith(rateLimitMessage)
	})

	it('renders ColdStartBanner when server cold start is active', () => {
		renderLoginPage({ authOverrides: { isColdStarting: true } })

		expect(
			screen.getByText(/conectando ao servidor\.\.\./i),
		).toBeInTheDocument()
	})
})
