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
		update: vi.fn(),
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

	it('renders KPI summary cards, ADMIN scope copy, and customer rows', async () => {
		renderCustomersPage(ADMIN_USER)

		const table = await screen.findByRole('table')
		expect(
			screen.getByText(/visão global de todos os clientes cadastrados/i),
		).toBeInTheDocument()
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

	it('updates only modified fields via EditCustomerModal and syncs list from returned Customer', async () => {
		const user = userEvent.setup()
		const updatedCustomer: Customer = {
			...MOCK_CUSTOMERS[0],
			name: 'Ana Paula Souza',
			email: 'ana.nova@cliente.com',
			updated_at: '2026-01-25T10:00:00.000Z',
		}
		vi.mocked(customerService.update).mockResolvedValue(updatedCustomer)

		renderCustomersPage(ADMIN_USER)
		const table = await screen.findByRole('table')

		await user.click(
			within(table).getByRole('button', { name: 'Editar cliente Ana Paula' }),
		)

		const dialog = screen.getByRole('dialog', {
			name: 'Editar cliente',
		})
		const saveButton = within(dialog).getByRole('button', {
			name: 'Salvar alterações',
		})
		expect(saveButton).toBeDisabled()

		const nameInput = within(dialog).getByLabelText(/nome completo/i)
		const emailInput = within(dialog).getByLabelText(/e-mail/i)
		await user.clear(nameInput)
		await user.type(nameInput, '  Ana Paula Souza  ')
		await user.clear(emailInput)
		await user.type(emailInput, 'ANA.NOVA@CLIENTE.COM')

		expect(saveButton).toBeEnabled()
		await user.click(saveButton)

		expect(customerService.update).toHaveBeenCalledWith(MOCK_CUSTOMERS[0].id, {
			name: 'Ana Paula Souza',
			email: 'ana.nova@cliente.com',
		})
		expect(toast.success).toHaveBeenCalledWith(
			'Cliente atualizado com sucesso!',
		)
		expect(
			await within(table).findByText('Ana Paula Souza'),
		).toBeInTheDocument()
		expect(within(table).getByText('ana.nova@cliente.com')).toBeInTheDocument()
	})

	it('toggles customer status directly from table switch and updates KPIs', async () => {
		const user = userEvent.setup()
		let resolveToggle: ((customer: Customer) => void) | undefined
		vi.mocked(customerService.update).mockImplementation(
			() =>
				new Promise<Customer>((resolve) => {
					resolveToggle = resolve
				}),
		)

		renderCustomersPage(ADMIN_USER)
		const table = await screen.findByRole('table')

		const anaSwitch = within(table).getByRole('switch', {
			name: 'Alternar status de Ana Paula',
		})
		const brunoSwitch = within(table).getByRole('switch', {
			name: 'Alternar status de Bruno Costa',
		})
		expect(anaSwitch).toHaveAttribute('aria-checked', 'true')

		await user.click(anaSwitch)

		expect(anaSwitch).toBeDisabled()
		expect(brunoSwitch).toBeEnabled()
		expect(customerService.update).toHaveBeenCalledWith(MOCK_CUSTOMERS[0].id, {
			status: false,
		})

		resolveToggle?.({
			...MOCK_CUSTOMERS[0],
			status: false,
			updated_at: '2026-01-26T10:00:00.000Z',
		})

		expect(
			await within(table).findByRole('switch', {
				name: 'Alternar status de Ana Paula',
				checked: false,
			}),
		).toBeEnabled()
		expect(toast.success).toHaveBeenCalledWith('Cliente inativado com sucesso!')

		const statsRegion = screen.getByRole('region', {
			name: 'Resumo de clientes',
		})
		expect(within(statsRegion).getByText('3')).toBeInTheDocument()
		expect(within(statsRegion).getByText('1')).toBeInTheDocument()
		expect(within(statsRegion).getByText('2')).toBeInTheDocument()
	})

	it('toggles customer status inside CustomerDetailDrawer and syncs table', async () => {
		const user = userEvent.setup()
		vi.mocked(customerService.getById).mockResolvedValue(MOCK_CUSTOMERS[2])
		vi.mocked(customerService.update).mockResolvedValue({
			...MOCK_CUSTOMERS[2],
			status: true,
			updated_at: '2026-01-26T15:00:00.000Z',
		})

		renderCustomersPage(ADMIN_USER)
		const table = await screen.findByRole('table')

		await user.click(
			within(table).getByRole('button', {
				name: 'Ver detalhes de Daniela Silva',
			}),
		)

		const drawer = screen.getByRole('dialog', { name: 'Detalhes do cliente' })
		const drawerSwitch = await within(drawer).findByRole('switch', {
			name: 'Alternar status de Daniela Silva',
		})
		expect(drawerSwitch).toHaveAttribute('aria-checked', 'false')

		await user.click(drawerSwitch)

		expect(customerService.update).toHaveBeenCalledWith(MOCK_CUSTOMERS[2].id, {
			status: true,
		})
		expect(toast.success).toHaveBeenCalledWith('Cliente ativado com sucesso!')
		expect(
			await within(drawer).findByRole('switch', {
				name: 'Alternar status de Daniela Silva',
				checked: true,
			}),
		).toBeInTheDocument()
		expect(
			within(table).getByRole('switch', {
				name: 'Alternar status de Daniela Silva',
			}),
		).toHaveAttribute('aria-checked', 'true')
	})

	it('keeps previous status and notifies error when quick status toggle fails', async () => {
		const user = userEvent.setup()
		vi.mocked(customerService.update).mockRejectedValue(
			new Error('Server failed'),
		)

		renderCustomersPage(ADMIN_USER)
		const table = await screen.findByRole('table')

		const anaSwitch = within(table).getByRole('switch', {
			name: 'Alternar status de Ana Paula',
		})

		await user.click(anaSwitch)

		expect(toast.error).toHaveBeenCalledWith(
			'Ocorreu um erro inesperado. Tente novamente.',
		)
		expect(anaSwitch).toHaveAttribute('aria-checked', 'true')
		expect(anaSwitch).toBeEnabled()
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

	it('shows USER scope copy and hides delete buttons in table and detail drawer (RBAC)', async () => {
		const user = userEvent.setup()
		vi.mocked(customerService.getById).mockResolvedValue(MOCK_CUSTOMERS[0])

		renderCustomersPage(STANDARD_USER)
		const table = await screen.findByRole('table')

		expect(
			screen.getByText(/gerencie os seus clientes cadastrados/i),
		).toBeInTheDocument()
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
			within(drawer).getByRole('button', { name: 'Editar cliente' }),
		).toBeInTheDocument()
	})
})
