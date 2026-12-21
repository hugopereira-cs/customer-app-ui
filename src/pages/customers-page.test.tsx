import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { toast } from 'sonner'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
	AuthContext,
	type AuthContextValue,
} from '../contexts/auth-context-instance'
import { customerService } from '../services/customer-service'
import type { User } from '../types/auth'
import type { Customer } from '../types/customer'
import { CustomersPage } from './customers-page'

vi.mock('sonner', () => ({
	toast: {
		success: vi.fn(),
		error: vi.fn(),
		warning: vi.fn(),
		info: vi.fn(),
	},
}))

vi.mock('../services/customer-service', () => ({
	customerService: {
		list: vi.fn(),
		getById: vi.fn(),
		create: vi.fn(),
		updateEmail: vi.fn(),
		remove: vi.fn(),
	},
}))

const ADMIN_USER: User = {
	id: '507f1f77bcf86cd799439001',
	name: 'Carla Admin',
	email: 'admin@empresa.com',
	role: 'ADMIN',
}

const STANDARD_USER: User = {
	id: '507f1f77bcf86cd799439002',
	name: 'Lucas Operador',
	email: 'lucas@empresa.com',
	role: 'USER',
}

const MOCK_CUSTOMERS: Customer[] = [
	{
		id: '507f1f77bcf86cd799439011',
		name: 'Ana Paula',
		email: 'ana@cliente.com',
		status: true,
		created_at: '2026-01-10T14:30:00.000Z',
		updated_at: '2026-01-12T16:45:00.000Z',
	},
	{
		id: '507f1f77bcf86cd799439012',
		name: 'Bruno Costa',
		email: 'bruno@cliente.com',
		status: true,
		created_at: '2026-01-11T09:15:00.000Z',
		updated_at: '2026-01-11T09:15:00.000Z',
	},
	{
		id: '507f1f77bcf86cd799439013',
		name: 'Daniela Silva',
		email: 'daniela@cliente.com',
		status: false,
		created_at: '2026-01-08T18:00:00.000Z',
		updated_at: '2026-01-09T10:00:00.000Z',
	},
]

function renderCustomersPage(user: User = ADMIN_USER) {
	const authValue: AuthContextValue = {
		user,
		isAuthenticated: true,
		isBootstrapping: false,
		isColdStarting: false,
		login: vi.fn(),
		register: vi.fn(),
		logout: vi.fn().mockResolvedValue(undefined),
		refreshProfile: vi.fn().mockResolvedValue(user),
	}

	render(
		<AuthContext.Provider value={authValue}>
			<MemoryRouter>
				<CustomersPage />
			</MemoryRouter>
		</AuthContext.Provider>,
	)

	return { authValue }
}

describe('CustomersPage', () => {
	beforeEach(() => {
		vi.mocked(customerService.list).mockResolvedValue([...MOCK_CUSTOMERS])
	})

	it('renders KPI summary cards and customer rows', async () => {
		renderCustomersPage(ADMIN_USER)

		const table = await screen.findByRole('table')
		expect(within(table).getByText('Ana Paula')).toBeInTheDocument()
		expect(within(table).getByText('Bruno Costa')).toBeInTheDocument()
		expect(within(table).getByText('Daniela Silva')).toBeInTheDocument()

		const statsRegion = screen.getByRole('region', {
			name: 'Resumo de clientes',
		})
		expect(within(statsRegion).getByText('3')).toBeInTheDocument()
		expect(within(statsRegion).getByText('2')).toBeInTheDocument()
		expect(within(statsRegion).getByText('1')).toBeInTheDocument()
	})

	it('filters customers by search query and status filter', async () => {
		const user = userEvent.setup()
		renderCustomersPage(ADMIN_USER)

		const table = await screen.findByRole('table')
		const searchInput = screen.getByRole('searchbox', {
			name: /buscar clientes por nome ou e-mail/i,
		})

		await user.type(searchInput, 'bruno@')
		expect(within(table).getByText('Bruno Costa')).toBeInTheDocument()
		expect(within(table).queryByText('Ana Paula')).not.toBeInTheDocument()

		await user.click(screen.getByRole('button', { name: 'Limpar busca' }))
		expect(within(table).getByText('Ana Paula')).toBeInTheDocument()

		await user.click(screen.getByRole('button', { name: 'Inativos' }))
		expect(within(table).getByText('Daniela Silva')).toBeInTheDocument()
		expect(within(table).queryByText('Ana Paula')).not.toBeInTheDocument()

		await user.type(searchInput, 'nao-existe')
		expect(screen.getByText('Nenhum cliente encontrado')).toBeInTheDocument()

		await user.click(
			screen.getAllByRole('button', { name: 'Limpar filtros' })[0],
		)
		const restoredTable = await screen.findByRole('table')
		expect(within(restoredTable).getByText('Ana Paula')).toBeInTheDocument()
		expect(within(restoredTable).getByText('Daniela Silva')).toBeInTheDocument()
	})

	it('creates a new customer via modal with Zod validation and Sonner toast', async () => {
		const user = userEvent.setup()
		const createdCustomer: Customer = {
			id: '507f1f77bcf86cd799439099',
			name: 'Eduardo Lima',
			email: 'eduardo@cliente.com',
			status: true,
			created_at: '2026-01-20T12:00:00.000Z',
			updated_at: '2026-01-20T12:00:00.000Z',
		}
		vi.mocked(customerService.create).mockResolvedValue(createdCustomer)

		renderCustomersPage(ADMIN_USER)
		await screen.findByRole('table')

		await user.click(screen.getByRole('button', { name: 'Novo cliente' }))
		const dialog = screen.getByRole('dialog', { name: 'Novo cliente' })

		await user.click(
			within(dialog).getByRole('button', { name: 'Cadastrar cliente' }),
		)
		expect(
			within(dialog).getByText('O nome é obrigatório.'),
		).toBeInTheDocument()
		expect(
			within(dialog).getByText('O e-mail é obrigatório.'),
		).toBeInTheDocument()
		expect(customerService.create).not.toHaveBeenCalled()

		await user.type(
			within(dialog).getByLabelText(/nome completo/i),
			'Eduardo Lima',
		)
		await user.type(
			within(dialog).getByLabelText(/e-mail/i),
			'EDUARDO@CLIENTE.COM',
		)
		await user.click(
			within(dialog).getByRole('button', { name: 'Cadastrar cliente' }),
		)

		expect(customerService.create).toHaveBeenCalledWith({
			name: 'Eduardo Lima',
			email: 'eduardo@cliente.com',
			status: true,
		})
		expect(toast.success).toHaveBeenCalledWith(
			'Cliente cadastrado com sucesso!',
		)

		const table = screen.getByRole('table')
		expect(within(table).getByText('Eduardo Lima')).toBeInTheDocument()
		const statsRegion = screen.getByRole('region', {
			name: 'Resumo de clientes',
		})
		expect(within(statsRegion).getByText('4')).toBeInTheDocument()
	})

	it('updates customer email when PATCH returns a plain string and syncs list', async () => {
		const user = userEvent.setup()
		vi.mocked(customerService.updateEmail).mockResolvedValue(
			'Customer updated successfully',
		)
		vi.mocked(customerService.list)
			.mockResolvedValueOnce([...MOCK_CUSTOMERS])
			.mockResolvedValueOnce([
				{ ...MOCK_CUSTOMERS[0], email: 'ana.nova@cliente.com' },
				MOCK_CUSTOMERS[1],
				MOCK_CUSTOMERS[2],
			])

		renderCustomersPage(ADMIN_USER)
		const table = await screen.findByRole('table')

		await user.click(
			within(table).getByRole('button', { name: 'Editar e-mail de Ana Paula' }),
		)

		const dialog = screen.getByRole('dialog', {
			name: 'Editar e-mail do cliente',
		})
		const emailInput = within(dialog).getByLabelText(/novo e-mail/i)
		await user.clear(emailInput)
		await user.type(emailInput, 'ANA.NOVA@CLIENTE.COM')
		await user.click(
			within(dialog).getByRole('button', { name: 'Salvar e-mail' }),
		)

		expect(customerService.updateEmail).toHaveBeenCalledWith(
			MOCK_CUSTOMERS[0].id,
			{ email: 'ana.nova@cliente.com' },
		)
		expect(toast.success).toHaveBeenCalledWith(
			'E-mail do cliente atualizado com sucesso!',
		)
		expect(
			await within(table).findByText('ana.nova@cliente.com'),
		).toBeInTheDocument()
	})

	it('fetches GET /customers/:id and displays details in CustomerDetailDrawer', async () => {
		const user = userEvent.setup()
		vi.mocked(customerService.getById).mockResolvedValue(MOCK_CUSTOMERS[0])

		renderCustomersPage(ADMIN_USER)
		const table = await screen.findByRole('table')

		await user.click(
			within(table).getByRole('button', { name: 'Ver detalhes de Ana Paula' }),
		)

		expect(customerService.getById).toHaveBeenCalledWith(MOCK_CUSTOMERS[0].id)

		const drawer = screen.getByRole('dialog', { name: 'Detalhes do cliente' })
		expect(
			await within(drawer).findByText(MOCK_CUSTOMERS[0].id),
		).toBeInTheDocument()
		expect(within(drawer).getByText('ana@cliente.com')).toBeInTheDocument()
		expect(
			within(drawer).getByRole('button', { name: 'Excluir cliente' }),
		).toBeInTheDocument()
	})

	it('allows ADMIN to delete a customer through confirmation modal', async () => {
		const user = userEvent.setup()
		vi.mocked(customerService.remove).mockResolvedValue(
			'Customer deleted successfully',
		)

		renderCustomersPage(ADMIN_USER)
		const table = await screen.findByRole('table')

		await user.click(
			within(table).getByRole('button', {
				name: 'Excluir cliente Daniela Silva',
			}),
		)

		const dialog = screen.getByRole('dialog', { name: 'Excluir cliente' })
		expect(within(dialog).getByText('Daniela Silva')).toBeInTheDocument()

		await user.click(
			within(dialog).getByRole('button', { name: 'Confirmar exclusão' }),
		)

		expect(customerService.remove).toHaveBeenCalledWith(MOCK_CUSTOMERS[2].id)
		expect(toast.success).toHaveBeenCalledWith('Cliente excluído com sucesso!')
		expect(within(table).queryByText('Daniela Silva')).not.toBeInTheDocument()
	})

	it('hides delete buttons in table and detail drawer for USER role (RBAC)', async () => {
		const user = userEvent.setup()
		vi.mocked(customerService.getById).mockResolvedValue(MOCK_CUSTOMERS[0])

		renderCustomersPage(STANDARD_USER)
		const table = await screen.findByRole('table')

		expect(
			screen.queryByRole('button', { name: /excluir/i }),
		).not.toBeInTheDocument()

		await user.click(
			within(table).getByRole('button', { name: 'Ver detalhes de Ana Paula' }),
		)

		const drawer = screen.getByRole('dialog', { name: 'Detalhes do cliente' })
		expect(
			await within(drawer).findByText(MOCK_CUSTOMERS[0].id),
		).toBeInTheDocument()
		expect(
			within(drawer).queryByRole('button', { name: /excluir/i }),
		).not.toBeInTheDocument()
		expect(
			within(drawer).getByRole('button', { name: 'Editar e-mail' }),
		).toBeInTheDocument()
	})
})
