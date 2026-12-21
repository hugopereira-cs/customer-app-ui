import { FiUserCheck, FiUsers, FiUserX } from 'react-icons/fi'

export interface CustomerStatsProps {
	total: number
	active: number
	inactive: number
	isLoading?: boolean
}

function formatPercentage(part: number, total: number): string {
	if (total === 0) {
		return '0%'
	}

	return `${Math.round((part / total) * 100)}%`
}

export function CustomerStats({
	total,
	active,
	inactive,
	isLoading = false,
}: CustomerStatsProps) {
	const cards = [
		{
			id: 'total',
			label: 'Total de clientes',
			value: total,
			caption:
				total === 1 ? '1 cliente cadastrado' : `${total} clientes na base`,
			icon: FiUsers,
			iconContainerClass: 'bg-indigo-50 text-indigo-600 ring-indigo-600/15',
		},
		{
			id: 'active',
			label: 'Clientes ativos',
			value: active,
			caption: `${formatPercentage(active, total)} da base total`,
			icon: FiUserCheck,
			iconContainerClass: 'bg-emerald-50 text-emerald-600 ring-emerald-600/15',
		},
		{
			id: 'inactive',
			label: 'Clientes inativos',
			value: inactive,
			caption: `${formatPercentage(inactive, total)} da base total`,
			icon: FiUserX,
			iconContainerClass: 'bg-rose-50 text-rose-600 ring-rose-600/15',
		},
	]

	return (
		<section
			aria-label="Resumo de clientes"
			className="grid grid-cols-1 gap-4 sm:grid-cols-3"
		>
			{cards.map((card) => {
				const Icon = card.icon

				return (
					<article
						key={card.id}
						className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm"
					>
						<div className="flex items-start justify-between gap-4">
							<div className="min-w-0">
								<p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
									{card.label}
								</p>

								{isLoading ? (
									<div className="mt-3 space-y-2">
										<div className="h-8 w-16 animate-pulse rounded-lg bg-slate-200" />
										<div className="h-3.5 w-28 animate-pulse rounded bg-slate-100" />
									</div>
								) : (
									<>
										<p className="mt-2 text-3xl font-bold tracking-tight text-slate-900 tabular-nums">
											{card.value}
										</p>
										<p className="mt-1 text-xs text-slate-500">
											{card.caption}
										</p>
									</>
								)}
							</div>

							<span
								aria-hidden="true"
								className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${card.iconContainerClass}`}
							>
								<Icon className="h-5 w-5" />
							</span>
						</div>
					</article>
				)
			})}
		</section>
	)
}
