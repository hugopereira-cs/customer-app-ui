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
import { RegisterPage } from './register-page'

vi.mock('sonner', () => ({
	toast: {
		success: vi.fn(),
		error: vi.fn(),
		warning: vi.fn(),
		info: vi.fn(),
	},
}))

const MOCK_REGISTER_RESPONSE = {
	id: '507f1f77bcf86cd799439011',
	name: 'Maria Oliveira',
	email: 'maria@empresa.com',
	role: 'USER' as const,
	created_at: '2026-01-15T12:00:00.000Z',
}

function createAxiosError(
	status: number,
	data: Record<string, unknown>,
	url: string = AUTH_ROUTES.REGISTER,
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

function renderRegisterPage(authOverrides?: Partial<AuthContextValue>) {
	const authValue: AuthContextValue = {
		user: null,
		isAuthenticated: false,
		isBootstrapping: false,
		isColdStarting: false,
		login: vi.fn(),
		register: vi.fn().mockResolvedValue(MOCK_REGISTER_RESPONSE),
		logout: vi.fn(),
		refreshProfile: vi.fn(),
		...authOverrides,
	}

	render(
		<AuthContext.Provider value={authValue}>
			<MemoryRouter initialEntries={['/register']}>
				<Routes>
					<Route path="/register" element={<RegisterPage />} />
					<Route path="/login" element={<LoginPage />} />
				</Routes>
			</MemoryRouter>
		</AuthContext.Provider>,
	)

	return { authValue }
}

describe('RegisterPage', () => {
	it('validates name, email, and minimum password length with Zod', async () => {
		const user = userEvent.setup()
		const { authValue } = renderRegisterPage()

		await user.click(screen.getByRole('button', { name: 'Criar conta' }))

		expect(screen.getByText('O nome é obrigatório.')).toBeInTheDocument()
		expect(screen.getByText('O e-mail é obrigatório.')).toBeInTheDocument()
		expect(screen.getByText('A senha é obrigatória.')).toBeInTheDocument()
		expect(authValue.register).not.toHaveBeenCalled()

		await user.type(screen.getByLabelText(/nome completo/i), 'Maria Oliveira')
		await user.type(screen.getByLabelText(/e-mail/i), 'maria@empresa.com')
		await user.type(screen.getByLabelText(/^senha/i), '12345')
		await user.click(screen.getByRole('button', { name: 'Criar conta' }))

		expect(
			screen.getByText('A senha deve ter pelo menos 6 caracteres.'),
		).toBeInTheDocument()
		expect(authValue.register).not.toHaveBeenCalled()
	})

	it('highlights the email field and displays error toast on 409 conflict', async () => {
		const user = userEvent.setup()
		const registerMock = vi.fn().mockRejectedValue(
			createAxiosError(HTTP_STATUS.CONFLICT, {
				message: 'Email already exists',
			}),
		)
		renderRegisterPage({ register: registerMock })

		await user.type(screen.getByLabelText(/nome completo/i), 'Maria Oliveira')
		await user.type(screen.getByLabelText(/e-mail/i), 'maria@empresa.com')
		await user.type(screen.getByLabelText(/^senha/i), 'senha123')
		await user.click(screen.getByRole('button', { name: 'Criar conta' }))

		const emailInput = screen.getByLabelText(/e-mail/i)
		expect(emailInput).toHaveAttribute('aria-invalid', 'true')
		expect(
			await screen.findAllByText('Este e-mail já está cadastrado.'),
		).toHaveLength(2)
		expect(toast.error).toHaveBeenCalledWith('Este e-mail já está cadastrado.')
	})

	it('maps API 400 validation errors array to form fields', async () => {
		const user = userEvent.setup()
		const registerMock = vi.fn().mockRejectedValue(
			createAxiosError(HTTP_STATUS.BAD_REQUEST, {
				message: 'Validation failed',
				errors: [
					{
						field: 'email',
						message: 'Invalid email address',
					},
				],
			}),
		)
		renderRegisterPage({ register: registerMock })

		await user.type(screen.getByLabelText(/nome completo/i), 'Maria Oliveira')
		await user.type(screen.getByLabelText(/e-mail/i), 'maria@empresa.com')
		await user.type(screen.getByLabelText(/^senha/i), 'senha123')
		await user.click(screen.getByRole('button', { name: 'Criar conta' }))

		expect(
			await screen.findByText('Informe um endereço de e-mail válido.'),
		).toBeInTheDocument()
		expect(toast.error).toHaveBeenCalledWith(
			'Verifique os campos destacados e tente novamente.',
		)
	})

	it('registers successfully, shows Sonner toast, and redirects to /login with prefilled email', async () => {
		const user = userEvent.setup()
		const { authValue } = renderRegisterPage()

		await user.type(
			screen.getByLabelText(/nome completo/i),
			'  Maria Oliveira  ',
		)
		await user.type(screen.getByLabelText(/e-mail/i), '  MARIA@EMPRESA.COM  ')
		await user.type(screen.getByLabelText(/^senha/i), 'senha123')
		await user.click(screen.getByRole('button', { name: 'Criar conta' }))

		expect(authValue.register).toHaveBeenCalledWith({
			name: 'Maria Oliveira',
			email: 'maria@empresa.com',
			password: 'senha123',
		})
		expect(toast.success).toHaveBeenCalledWith(
			'Conta criada com sucesso! Faça login para continuar.',
		)

		expect(
			await screen.findByRole('heading', { name: 'Entrar no Customer App' }),
		).toBeInTheDocument()
		expect(screen.getByLabelText(/e-mail/i)).toHaveValue('maria@empresa.com')
	})
})
