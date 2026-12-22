import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FiRefreshCw } from 'react-icons/fi'
import { toast } from 'sonner'
import { CustomerDetailDrawer } from '../components/customers/customer-detail-drawer'
import {
	CustomerFilters,
	type CustomerStatusFilter,
} from '../components/customers/customer-filters'
import { CustomerModal } from '../components/customers/customer-modal'
import { CustomerStats } from '../components/customers/customer-stats'
import { CustomerTable } from '../components/customers/customer-table'
import { DeleteCustomerModal } from '../components/customers/delete-customer-modal'
import { EditCustomerModal } from '../components/customers/edit-customer-modal'
import { AppHeader } from '../components/layout/app-header'
import { ColdStartBanner } from '../components/layout/cold-start-banner'
import { Button } from '../components/ui/button'
import { USER_ROLE_LABELS, USER_ROLES } from '../constants/roles'
import { useAuth } from '../hooks/use-auth'
import { customerService } from '../services/customer-service'
import type { Customer } from '../types/customer'
import { parseApiError } from '../utils/api-error'

export function CustomersPage() {
	const { user } = useAuth()
	const canDelete = user?.role === USER_ROLES.ADMIN

	const [customers, setCustomers] = useState<Customer[]>([])
	const [isLoading, setIsLoading] = useState(true)
	const [isRefreshing, setIsRefreshing] = useState(false)
	const [error, setError] = useState<string | null>(null)

	const [searchQuery, setSearchQuery] = useState('')
	const [statusFilter, setStatusFilter] = useState<CustomerStatusFilter>('all')

	const [isCreateModalOpen, setIsCreateModalOpen] = useState(false)
	const [detailCustomerId, setDetailCustomerId] = useState<string | null>(null)
	const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
	const [deletingCustomer, setDeletingCustomer] = useState<Customer | null>(
		null,
	)
	const [togglingCustomerIds, setTogglingCustomerIds] = useState<Set<string>>(
		() => new Set(),
	)
	const togglingIdsRef = useRef<Set<string>>(new Set())

	const loadCustomers = useCallback(
		async (options?: { silent?: boolean; notifyOnError?: boolean }) => {
			const isSilent = options?.silent ?? false
			const shouldNotifyOnError = options?.notifyOnError ?? false

			if (isSilent) {
				setIsRefreshing(true)
			} else {
				setIsLoading(true)
				setError(null)
			}

			try {
				const list = await customerService.list()
				setCustomers(list)
				setError(null)
			} catch (err) {
				const parsed = parseApiError(err)

				if (!isSilent) {
					setError(parsed.message)
				} else if (
					shouldNotifyOnError &&
					!parsed.isSessionExpired &&
					!parsed.isForbidden
				) {
					toast.error(parsed.message)
				}
			} finally {
				if (isSilent) {
					setIsRefreshing(false)
				} else {
					setIsLoading(false)
				}
			}
		},
		[],
	)

	useEffect(() => {
		let isCancelled = false

		async function fetchInitialCustomers() {
			setIsLoading(true)
			setError(null)

			try {
				const list = await customerService.list()

				if (!isCancelled) {
					setCustomers(list)
				}
			} catch (err) {
				if (!isCancelled) {
					const parsed = parseApiError(err)
					setError(parsed.message)
				}
			} finally {
				if (!isCancelled) {
					setIsLoading(false)
				}
			}
		}

		void fetchInitialCustomers()

		return () => {
			isCancelled = true
		}
	}, [])

	useEffect(() => {
		if (!canDelete) {
			setDeletingCustomer(null)
		}
	}, [canDelete])

	const stats = useMemo(() => {
		let active = 0

		for (const customer of customers) {
			if (customer.status) {
				active += 1
			}
		}

		return {
			total: customers.length,
			active,
			inactive: customers.length - active,
		}
	}, [customers])

	const normalizedSearch = searchQuery.trim().toLowerCase()
	const hasActiveFilters = normalizedSearch.length > 0 || statusFilter !== 'all'

	const filteredCustomers = useMemo(() => {
		return customers.filter((customer) => {
			if (statusFilter === 'active' && !customer.status) {
				return false
			}

			if (statusFilter === 'inactive' && customer.status) {
				return false
			}

			if (normalizedSearch.length > 0) {
				const matchesName = customer.name
					.toLowerCase()
					.includes(normalizedSearch)
				const matchesEmail = customer.email
					.toLowerCase()
					.includes(normalizedSearch)

				return matchesName || matchesEmail
			}

			return true
		})
	}, [customers, statusFilter, normalizedSearch])

	function handleClearFilters() {
		setSearchQuery('')
		setStatusFilter('all')
	}

	function handleCustomerCreated(createdCustomer: Customer) {
		setError(null)
		setCustomers((previous) => {
			const withoutDuplicate = previous.filter(
				(item) => item.id !== createdCustomer.id,
			)
			return [createdCustomer, ...withoutDuplicate]
		})
	}

	function handleCustomerUpdated(updatedCustomer: Customer) {
		setCustomers((previous) =>
			previous.map((item) =>
				item.id === updatedCustomer.id ? updatedCustomer : item,
			),
		)
	}

	async function handleToggleCustomerStatus(customer: Customer) {
		if (togglingIdsRef.current.has(customer.id)) {
			return
		}

		togglingIdsRef.current.add(customer.id)
		setTogglingCustomerIds(new Set(togglingIdsRef.current))

		try {
			const updatedCustomer = await customerService.update(customer.id, {
				status: !customer.status,
			})

			setCustomers((previous) =>
				previous.map((item) =>
					item.id === updatedCustomer.id ? updatedCustomer : item,
				),
			)

			setEditingCustomer((previous) =>
				previous?.id === updatedCustomer.id ? updatedCustomer : previous,
			)

			toast.success(
				updatedCustomer.status
					? 'Cliente ativado com sucesso!'
					: 'Cliente inativado com sucesso!',
			)
		} catch (err) {
			const parsed = parseApiError(err)

			if (!parsed.isSessionExpired && !parsed.isForbidden) {
				if (parsed.isRateLimited) {
					toast.warning(parsed.message)
				} else {
					toast.error(parsed.message)
				}
			}
		} finally {
			togglingIdsRef.current.delete(customer.id)
			setTogglingCustomerIds(new Set(togglingIdsRef.current))
		}
	}

	function handleCustomerDeleted(customerId: string) {
		setCustomers((previous) =>
			previous.filter((item) => item.id !== customerId),
		)

		if (detailCustomerId === customerId) {
			setDetailCustomerId(null)
		}

		if (editingCustomer?.id === customerId) {
			setEditingCustomer(null)
		}
	}

	const syncedDetailCustomer = useMemo(
		() =>
			detailCustomerId
				? (customers.find((item) => item.id === detailCustomerId) ?? null)
				: null,
		[customers, detailCustomerId],
	)

	const roleScopeDescription =
		user?.role === USER_ROLES.ADMIN
			? 'visão global de todos os clientes cadastrados.'
			: 'gerencie os seus clientes cadastrados.'

	const hasModalOpen =
		isCreateModalOpen || editingCustomer !== null || deletingCustomer !== null

	return (
		<div className="min-h-screen bg-slate-50">
			<AppHeader />

			<main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
				<ColdStartBanner />

				<div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<h1 className="text-2xl font-bold tracking-tight text-slate-900">
							Clientes
						</h1>
						<p className="mt-1 text-sm text-slate-600">
							{user
								? `Olá, ${user.name}. Perfil ${USER_ROLE_LABELS[user.role]} — ${roleScopeDescription}`
								: 'Acompanhe e gerencie sua base de clientes.'}
						</p>
					</div>

					<Button
						variant="secondary"
						size="sm"
						leftIcon={
							<FiRefreshCw
								className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
							/>
						}
						disabled={isLoading || isRefreshing}
						onClick={() =>
							void loadCustomers({ silent: true, notifyOnError: true })
						}
						className="w-fit"
					>
						{isRefreshing ? 'Atualizando...' : 'Atualizar lista'}
					</Button>
				</div>

				<CustomerStats
					total={stats.total}
					active={stats.active}
					inactive={stats.inactive}
					isLoading={isLoading}
				/>

				<CustomerFilters
					searchQuery={searchQuery}
					onSearchChange={setSearchQuery}
					statusFilter={statusFilter}
					onStatusFilterChange={setStatusFilter}
					onCreateClick={() => setIsCreateModalOpen(true)}
					totalCount={customers.length}
					filteredCount={filteredCustomers.length}
				/>

				<CustomerTable
					customers={filteredCustomers}
					isLoading={isLoading}
					error={error}
					hasActiveFilters={hasActiveFilters}
					canDelete={canDelete}
					togglingCustomerIds={togglingCustomerIds}
					onRetry={() => void loadCustomers()}
					onClearFilters={handleClearFilters}
					onCreateClick={() => setIsCreateModalOpen(true)}
					onViewDetails={(customer) => setDetailCustomerId(customer.id)}
					onEditCustomer={(customer) => setEditingCustomer(customer)}
					onToggleStatus={(customer) =>
						void handleToggleCustomerStatus(customer)
					}
					onDelete={(customer) => {
						if (canDelete) {
							setDeletingCustomer(customer)
						}
					}}
				/>
			</main>

			<CustomerModal
				isOpen={isCreateModalOpen}
				onClose={() => setIsCreateModalOpen(false)}
				onCreated={handleCustomerCreated}
			/>

			<EditCustomerModal
				customer={editingCustomer}
				onClose={() => setEditingCustomer(null)}
				onUpdated={handleCustomerUpdated}
			/>

			<CustomerDetailDrawer
				customerId={detailCustomerId}
				syncedCustomer={syncedDetailCustomer}
				canDelete={canDelete}
				isTogglingStatus={
					detailCustomerId !== null && togglingCustomerIds.has(detailCustomerId)
				}
				closeOnEsc={!hasModalOpen}
				onClose={() => setDetailCustomerId(null)}
				onEditCustomer={(customer) => setEditingCustomer(customer)}
				onToggleStatus={(customer) => void handleToggleCustomerStatus(customer)}
				onDelete={(customer) => {
					if (canDelete) {
						setDeletingCustomer(customer)
					}
				}}
			/>

			{canDelete ? (
				<DeleteCustomerModal
					customer={deletingCustomer}
					onClose={() => setDeletingCustomer(null)}
					onDeleted={handleCustomerDeleted}
				/>
			) : null}
		</div>
	)
}
