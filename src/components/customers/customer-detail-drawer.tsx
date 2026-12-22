import { useCallback, useEffect, useRef, useState } from 'react'
import {
	FiAlertTriangle,
	FiCalendar,
	FiClock,
	FiEdit2,
	FiHash,
	FiMail,
	FiRefreshCw,
	FiTrash2,
} from 'react-icons/fi'
import { customerService } from '../../services/customer-service'
import type { Customer } from '../../types/customer'
import { parseApiError } from '../../utils/api-error'
import { formatDate } from '../../utils/format-date'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Drawer } from '../ui/drawer'
import { Spinner } from '../ui/spinner'
import { Switch } from '../ui/switch'

export interface CustomerDetailDrawerProps {
	customerId: string | null
	syncedCustomer?: Customer | null
	canDelete: boolean
	isTogglingStatus?: boolean
	closeOnEsc?: boolean
	onClose: () => void
	onEditCustomer: (customer: Customer) => void
	onToggleStatus: (customer: Customer) => void
	onDelete: (customer: Customer) => void
}

function getInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean)

	if (parts.length === 0) {
		return 'C'
	}

	if (parts.length === 1) {
		return parts[0].slice(0, 2).toUpperCase()
	}

	return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function CustomerDetailDrawer({
	customerId,
	syncedCustomer = null,
	canDelete,
	isTogglingStatus = false,
	closeOnEsc = true,
	onClose,
	onEditCustomer,
	onToggleStatus,
	onDelete,
}: CustomerDetailDrawerProps) {
	const [customer, setCustomer] = useState<Customer | null>(null)
	const [isLoading, setIsLoading] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const requestIdRef = useRef(0)

	const fetchDetails = useCallback(async (id: string) => {
		const currentRequestId = requestIdRef.current + 1
		requestIdRef.current = currentRequestId

		setIsLoading(true)
		setError(null)

		try {
			const data = await customerService.getById(id)

			if (requestIdRef.current === currentRequestId) {
				setCustomer(data)
			}
		} catch (err) {
			if (requestIdRef.current === currentRequestId) {
				const parsed = parseApiError(err)
				setError(parsed.message)
				setCustomer(null)
			}
		} finally {
			if (requestIdRef.current === currentRequestId) {
				setIsLoading(false)
			}
		}
	}, [])

	useEffect(() => {
		if (!customerId) {
			requestIdRef.current += 1
			setCustomer(null)
			setError(null)
			setIsLoading(false)
			return
		}

		void fetchDetails(customerId)

		return () => {
			requestIdRef.current += 1
		}
	}, [customerId, fetchDetails])

	useEffect(() => {
		if (!syncedCustomer) {
			return
		}

		setCustomer((previous) =>
			previous && previous.id === syncedCustomer.id ? syncedCustomer : previous,
		)
	}, [syncedCustomer])

	return (
		<Drawer
			isOpen={customerId !== null}
			onClose={onClose}
			title="Detalhes do cliente"
			description="Informações completas sincronizadas com a API."
			size="md"
			closeOnEsc={closeOnEsc}
			footer={
				customer && !isLoading ? (
					<div className="flex w-full flex-wrap items-center justify-between gap-2">
						{canDelete ? (
							<Button
								variant="danger"
								size="md"
								leftIcon={<FiTrash2 className="h-4 w-4" />}
								onClick={() => onDelete(customer)}
							>
								Excluir cliente
							</Button>
						) : (
							<span />
						)}

						<Button
							variant="secondary"
							size="md"
							leftIcon={<FiEdit2 className="h-4 w-4" />}
							onClick={() => onEditCustomer(customer)}
						>
							Editar cliente
						</Button>
					</div>
				) : undefined
			}
		>
			{isLoading ? (
				<div className="flex flex-col items-center justify-center py-14 text-center">
					<Spinner
						size="lg"
						label="Carregando detalhes do cliente"
						className="text-indigo-600"
					/>
					<p className="mt-4 text-sm font-medium text-slate-700">
						Carregando detalhes do cliente...
					</p>
					<p className="mt-1 text-xs text-slate-500">
						Buscando os dados mais recentes no servidor.
					</p>
				</div>
			) : error ? (
				<div
					role="alert"
					className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center"
				>
					<div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
						<FiAlertTriangle className="h-5 w-5" aria-hidden="true" />
					</div>
					<h3 className="mt-3 text-sm font-semibold text-slate-900">
						Erro ao carregar detalhes
					</h3>
					<p className="mt-1 text-xs text-slate-600">{error}</p>
					<div className="mt-4 flex justify-center">
						<Button
							variant="secondary"
							size="sm"
							leftIcon={<FiRefreshCw className="h-3.5 w-3.5" />}
							onClick={() => {
								if (customerId) {
									void fetchDetails(customerId)
								}
							}}
						>
							Tentar novamente
						</Button>
					</div>
				</div>
			) : customer ? (
				<div className="space-y-6">
					<div className="flex items-center gap-4 rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4">
						<span
							aria-hidden="true"
							className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-xs"
						>
							{getInitials(customer.name)}
						</span>

						<div className="min-w-0 flex-1">
							<h3 className="truncate text-base font-bold text-slate-900">
								{customer.name}
							</h3>
							<div className="mt-1.5 flex items-center gap-2.5">
								<Switch
									size="sm"
									checked={customer.status}
									isLoading={isTogglingStatus}
									ariaLabel={`Alternar status de ${customer.name}`}
									onChange={() => onToggleStatus(customer)}
								/>
								<Badge variant={customer.status ? 'active' : 'inactive'} dot>
									{customer.status ? 'Ativo' : 'Inativo'}
								</Badge>
							</div>
						</div>
					</div>

					<dl className="space-y-3">
						<div className="rounded-xl border border-slate-200/80 bg-white p-4">
							<dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
								<FiHash className="h-3.5 w-3.5" aria-hidden="true" />
								Identificador (ID)
							</dt>
							<dd className="mt-1.5 break-all font-mono text-xs text-slate-800">
								{customer.id}
							</dd>
						</div>

						<div className="rounded-xl border border-slate-200/80 bg-white p-4">
							<dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
								<FiMail className="h-3.5 w-3.5" aria-hidden="true" />
								E-mail
							</dt>
							<dd className="mt-1.5 break-all text-sm font-medium text-slate-900">
								{customer.email}
							</dd>
						</div>

						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
							<div className="rounded-xl border border-slate-200/80 bg-white p-4">
								<dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
									<FiCalendar className="h-3.5 w-3.5" aria-hidden="true" />
									Criado em
								</dt>
								<dd className="mt-1.5 text-sm font-medium text-slate-900 tabular-nums">
									{formatDate(customer.created_at)}
								</dd>
							</div>

							<div className="rounded-xl border border-slate-200/80 bg-white p-4">
								<dt className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
									<FiClock className="h-3.5 w-3.5" aria-hidden="true" />
									Atualizado em
								</dt>
								<dd className="mt-1.5 text-sm font-medium text-slate-900 tabular-nums">
									{formatDate(customer.updated_at)}
								</dd>
							</div>
						</div>
					</dl>
				</div>
			) : null}
		</Drawer>
	)
}
