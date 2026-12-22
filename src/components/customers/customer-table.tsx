import {
	FiAlertTriangle,
	FiCalendar,
	FiEdit2,
	FiEye,
	FiMail,
	FiPlus,
	FiRefreshCw,
	FiSearch,
	FiTrash2,
	FiUsers,
} from 'react-icons/fi'
import type { Customer } from '../../types/customer'
import { formatDate } from '../../utils/format-date'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Switch } from '../ui/switch'

export interface CustomerTableProps {
	customers: Customer[]
	isLoading: boolean
	error: string | null
	hasActiveFilters: boolean
	canDelete: boolean
	togglingCustomerIds: ReadonlySet<string>
	onRetry: () => void
	onClearFilters: () => void
	onCreateClick: () => void
	onViewDetails: (customer: Customer) => void
	onEditCustomer: (customer: Customer) => void
	onToggleStatus: (customer: Customer) => void
	onDelete: (customer: Customer) => void
}

const SKELETON_ROWS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5'] as const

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

export function CustomerTable({
	customers,
	isLoading,
	error,
	hasActiveFilters,
	canDelete,
	togglingCustomerIds,
	onRetry,
	onClearFilters,
	onCreateClick,
	onViewDetails,
	onEditCustomer,
	onToggleStatus,
	onDelete,
}: CustomerTableProps) {
	if (isLoading) {
		return (
			<section
				aria-label="Carregando lista de clientes"
				aria-busy="true"
				className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
			>
				<div className="hidden lg:block">
					<div className="border-b border-slate-200 bg-slate-50/80 px-6 py-3.5">
						<div className="grid grid-cols-12 gap-4">
							<div className="col-span-3 h-3.5 w-20 animate-pulse rounded bg-slate-200" />
							<div className="col-span-3 h-3.5 w-20 animate-pulse rounded bg-slate-200" />
							<div className="col-span-2 h-3.5 w-16 animate-pulse rounded bg-slate-200" />
							<div className="col-span-2 h-3.5 w-20 animate-pulse rounded bg-slate-200" />
							<div className="col-span-2 ml-auto h-3.5 w-14 animate-pulse rounded bg-slate-200" />
						</div>
					</div>
					<div className="divide-y divide-slate-100">
						{SKELETON_ROWS.map((rowKey) => (
							<div
								key={rowKey}
								className="grid grid-cols-12 items-center gap-4 px-6 py-4"
							>
								<div className="col-span-3 flex items-center gap-3">
									<div className="h-9 w-9 shrink-0 animate-pulse rounded-lg bg-slate-200" />
									<div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
								</div>
								<div className="col-span-3 h-4 w-44 animate-pulse rounded bg-slate-100" />
								<div className="col-span-2 h-6 w-20 animate-pulse rounded-full bg-slate-100" />
								<div className="col-span-2 h-4 w-28 animate-pulse rounded bg-slate-100" />
								<div className="col-span-2 flex justify-end gap-2">
									<div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100" />
									<div className="h-8 w-8 animate-pulse rounded-lg bg-slate-100" />
								</div>
							</div>
						))}
					</div>
				</div>

				<div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:hidden">
					{SKELETON_ROWS.slice(0, 3).map((rowKey) => (
						<div
							key={rowKey}
							className="space-y-3 rounded-xl border border-slate-200 p-4"
						>
							<div className="flex items-center justify-between gap-2">
								<div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
								<div className="h-5 w-16 animate-pulse rounded-full bg-slate-100" />
							</div>
							<div className="h-3.5 w-48 animate-pulse rounded bg-slate-100" />
							<div className="flex gap-2 pt-2">
								<div className="h-8 flex-1 animate-pulse rounded-lg bg-slate-100" />
								<div className="h-8 flex-1 animate-pulse rounded-lg bg-slate-100" />
							</div>
						</div>
					))}
				</div>
			</section>
		)
	}

	if (error) {
		return (
			<section
				role="alert"
				className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-xs"
			>
				<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
					<FiAlertTriangle className="h-6 w-6" aria-hidden="true" />
				</div>
				<h2 className="mt-4 text-base font-semibold text-slate-900">
					Não foi possível carregar os clientes
				</h2>
				<p className="mx-auto mt-1.5 max-w-md text-sm text-slate-600">
					{error}
				</p>
				<div className="mt-5 flex justify-center">
					<Button
						variant="secondary"
						leftIcon={<FiRefreshCw className="h-4 w-4" />}
						onClick={onRetry}
					>
						Tentar novamente
					</Button>
				</div>
			</section>
		)
	}

	if (customers.length === 0) {
		if (hasActiveFilters) {
			return (
				<section className="rounded-2xl border border-slate-200/90 bg-white p-10 text-center shadow-xs">
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
						<FiSearch className="h-6 w-6" aria-hidden="true" />
					</div>
					<h2 className="mt-4 text-base font-semibold text-slate-900">
						Nenhum cliente encontrado
					</h2>
					<p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
						Não encontramos clientes com os filtros aplicados. Tente ajustar o
						termo de busca ou o status selecionado.
					</p>
					<div className="mt-5 flex justify-center">
						<Button variant="secondary" onClick={onClearFilters}>
							Limpar filtros
						</Button>
					</div>
				</section>
			)
		}

		return (
			<section className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center shadow-xs">
				<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
					<FiUsers className="h-6 w-6" aria-hidden="true" />
				</div>
				<h2 className="mt-4 text-base font-semibold text-slate-900">
					Nenhum cliente cadastrado
				</h2>
				<p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
					Sua base de clientes ainda está vazia. Cadastre o primeiro cliente
					para começar a acompanhar os registros.
				</p>
				<div className="mt-5 flex justify-center">
					<Button
						variant="primary"
						leftIcon={<FiPlus className="h-4 w-4" />}
						onClick={onCreateClick}
					>
						Novo cliente
					</Button>
				</div>
			</section>
		)
	}

	return (
		<section aria-label="Lista de clientes">
			<div className="hidden overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs lg:block">
				<div className="overflow-x-auto">
					<table className="w-full divide-y divide-slate-200 text-left">
						<thead className="bg-slate-50/90">
							<tr>
								<th
									scope="col"
									className="py-3.5 pr-3 pl-5 text-xs font-semibold uppercase tracking-wider text-slate-500"
								>
									Cliente
								</th>
								<th
									scope="col"
									className="px-3 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
								>
									E-mail
								</th>
								<th
									scope="col"
									className="px-3 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
								>
									Status
								</th>
								<th
									scope="col"
									className="px-3 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-500"
								>
									Criado em
								</th>
								<th
									scope="col"
									className="py-3.5 pr-5 pl-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500"
								>
									Ações
								</th>
							</tr>
						</thead>

						<tbody className="divide-y divide-slate-100 bg-white">
							{customers.map((customer) => {
								const isToggling = togglingCustomerIds.has(customer.id)

								return (
									<tr
										key={customer.id}
										className="transition-colors hover:bg-slate-50/70"
									>
										<td className="py-3.5 pr-3 pl-5">
											<div className="flex items-center gap-2.5">
												<span
													aria-hidden="true"
													className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/15"
												>
													{getInitials(customer.name)}
												</span>
												<span
													title={customer.name}
													className="max-w-44 truncate text-sm font-semibold text-slate-900 xl:max-w-52"
												>
													{customer.name}
												</span>
											</div>
										</td>

										<td className="px-3 py-3.5 text-sm text-slate-600">
											<span
												title={customer.email}
												className="block max-w-44 truncate xl:max-w-56"
											>
												{customer.email}
											</span>
										</td>

										<td className="whitespace-nowrap px-3 py-3.5">
											<div className="inline-flex items-center gap-2.5">
												<Switch
													size="sm"
													checked={customer.status}
													isLoading={isToggling}
													ariaLabel={`Alternar status de ${customer.name}`}
													onChange={() => onToggleStatus(customer)}
												/>
												<Badge
													variant={customer.status ? 'active' : 'inactive'}
													size="sm"
													dot
												>
													{customer.status ? 'Ativo' : 'Inativo'}
												</Badge>
											</div>
										</td>

										<td className="whitespace-nowrap px-3 py-3.5 text-xs text-slate-500 tabular-nums">
											{formatDate(customer.created_at)}
										</td>

										<td className="whitespace-nowrap py-3.5 pr-5 pl-3 text-right">
											<div className="inline-flex items-center justify-end gap-1">
												<Button
													variant="ghost"
													size="sm"
													leftIcon={<FiEye className="h-3.5 w-3.5" />}
													aria-label={`Ver detalhes de ${customer.name}`}
													onClick={() => onViewDetails(customer)}
												>
													Detalhes
												</Button>

												<Button
													variant="secondary"
													size="sm"
													leftIcon={<FiEdit2 className="h-3.5 w-3.5" />}
													aria-label={`Editar cliente ${customer.name}`}
													onClick={() => onEditCustomer(customer)}
												>
													Editar
												</Button>

												{canDelete ? (
													<Button
														variant="danger-ghost"
														size="sm"
														leftIcon={<FiTrash2 className="h-3.5 w-3.5" />}
														aria-label={`Excluir cliente ${customer.name}`}
														onClick={() => onDelete(customer)}
													>
														Excluir
													</Button>
												) : null}
											</div>
										</td>
									</tr>
								)
							})}
						</tbody>
					</table>
				</div>
			</div>

			<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
				{customers.map((customer) => {
					const isToggling = togglingCustomerIds.has(customer.id)

					return (
						<article
							key={customer.id}
							className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
						>
							<div className="flex items-start justify-between gap-3">
								<div className="flex min-w-0 items-center gap-3">
									<span
										aria-hidden="true"
										className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/15"
									>
										{getInitials(customer.name)}
									</span>
									<div className="min-w-0">
										<h3 className="truncate text-sm font-semibold text-slate-900">
											{customer.name}
										</h3>
										<p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
											<FiMail
												className="h-3.5 w-3.5 shrink-0"
												aria-hidden="true"
											/>
											<span className="truncate">{customer.email}</span>
										</p>
									</div>
								</div>

								<div className="flex shrink-0 items-center gap-2">
									<Switch
										size="sm"
										checked={customer.status}
										isLoading={isToggling}
										ariaLabel={`Alternar status de ${customer.name}`}
										onChange={() => onToggleStatus(customer)}
									/>
									<Badge
										variant={customer.status ? 'active' : 'inactive'}
										size="sm"
										dot
									>
										{customer.status ? 'Ativo' : 'Inativo'}
									</Badge>
								</div>
							</div>

							<p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
								<FiCalendar
									className="h-3.5 w-3.5 shrink-0"
									aria-hidden="true"
								/>
								<span>Criado em {formatDate(customer.created_at)}</span>
							</p>

							<div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
								<Button
									variant="ghost"
									size="sm"
									leftIcon={<FiEye className="h-3.5 w-3.5" />}
									aria-label={`Ver detalhes de ${customer.name}`}
									onClick={() => onViewDetails(customer)}
									className="flex-1"
								>
									Detalhes
								</Button>

								<Button
									variant="secondary"
									size="sm"
									leftIcon={<FiEdit2 className="h-3.5 w-3.5" />}
									aria-label={`Editar cliente ${customer.name}`}
									onClick={() => onEditCustomer(customer)}
									className="flex-1"
								>
									Editar
								</Button>

								{canDelete ? (
									<Button
										variant="danger-ghost"
										size="sm"
										leftIcon={<FiTrash2 className="h-3.5 w-3.5" />}
										aria-label={`Excluir cliente ${customer.name}`}
										onClick={() => onDelete(customer)}
										className="w-full"
									>
										Excluir
									</Button>
								) : null}
							</div>
						</article>
					)
				})}
			</div>
		</section>
	)
}
