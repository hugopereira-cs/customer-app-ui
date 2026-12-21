import { FiPlus, FiSearch, FiX } from 'react-icons/fi'
import { Button } from '../ui/button'

export type CustomerStatusFilter = 'all' | 'active' | 'inactive'

export interface CustomerFiltersProps {
	searchQuery: string
	onSearchChange: (value: string) => void
	statusFilter: CustomerStatusFilter
	onStatusFilterChange: (value: CustomerStatusFilter) => void
	onCreateClick: () => void
	totalCount: number
	filteredCount: number
}

const STATUS_FILTER_OPTIONS: ReadonlyArray<{
	value: CustomerStatusFilter
	label: string
}> = [
	{ value: 'all', label: 'Todos' },
	{ value: 'active', label: 'Ativos' },
	{ value: 'inactive', label: 'Inativos' },
]

export function CustomerFilters({
	searchQuery,
	onSearchChange,
	statusFilter,
	onStatusFilterChange,
	onCreateClick,
	totalCount,
	filteredCount,
}: CustomerFiltersProps) {
	const hasActiveFilters =
		searchQuery.trim().length > 0 || statusFilter !== 'all'

	return (
		<section
			aria-label="Filtros e ações de clientes"
			className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
		>
			<div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
				<div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center">
					<div className="relative flex-1 sm:max-w-sm">
						<span
							aria-hidden="true"
							className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400"
						>
							<FiSearch className="h-4 w-4" />
						</span>

						<input
							type="search"
							value={searchQuery}
							onChange={(event) => onSearchChange(event.target.value)}
							placeholder="Buscar por nome ou e-mail..."
							aria-label="Buscar clientes por nome ou e-mail"
							className="block h-10 w-full rounded-lg border border-slate-300 bg-white pr-9 pl-10 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
						/>

						{searchQuery ? (
							<button
								type="button"
								onClick={() => onSearchChange('')}
								aria-label="Limpar busca"
								className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3 text-slate-400 transition-colors hover:text-slate-600 focus-visible:text-indigo-600 focus-visible:outline-none"
							>
								<FiX className="h-4 w-4" aria-hidden="true" />
							</button>
						) : null}
					</div>

					<fieldset
						aria-label="Filtrar por status"
						className="inline-flex w-fit items-center rounded-xl border border-slate-200 bg-slate-100/80 p-1"
					>
						{STATUS_FILTER_OPTIONS.map((option) => {
							const isSelected = statusFilter === option.value

							return (
								<button
									key={option.value}
									type="button"
									aria-pressed={isSelected}
									onClick={() => onStatusFilterChange(option.value)}
									className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 ${
										isSelected
											? 'bg-white text-indigo-700 shadow-xs'
											: 'text-slate-600 hover:text-slate-900'
									}`}
								>
									{option.label}
								</button>
							)
						})}
					</fieldset>
				</div>

				<Button
					variant="primary"
					size="md"
					leftIcon={<FiPlus className="h-4 w-4" />}
					onClick={onCreateClick}
					className="w-full shrink-0 sm:w-auto"
				>
					Novo cliente
				</Button>
			</div>

			{hasActiveFilters ? (
				<div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
					<span>
						Exibindo <strong className="text-slate-800">{filteredCount}</strong>{' '}
						de <strong className="text-slate-800">{totalCount}</strong>{' '}
						{totalCount === 1 ? 'cliente' : 'clientes'}
					</span>

					<button
						type="button"
						onClick={() => {
							onSearchChange('')
							onStatusFilterChange('all')
						}}
						className="cursor-pointer font-semibold text-indigo-600 transition-colors hover:text-indigo-700 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
					>
						Limpar filtros
					</button>
				</div>
			) : null}
		</section>
	)
}
