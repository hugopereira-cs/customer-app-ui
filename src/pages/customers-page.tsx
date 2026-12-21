import { FiCheckCircle, FiMail, FiShield, FiUsers } from 'react-icons/fi'
import { AppHeader } from '../components/layout/app-header'
import { ColdStartBanner } from '../components/layout/cold-start-banner'
import { Badge } from '../components/ui/badge'
import { USER_ROLE_LABELS, USER_ROLES } from '../constants/roles'
import { useAuth } from '../hooks/use-auth'
import { formatDate } from '../utils/format-date'

export function CustomersPage() {
	const { user } = useAuth()
	const isAdmin = user?.role === USER_ROLES.ADMIN

	return (
		<div className="min-h-screen bg-slate-50">
			<AppHeader />

			<main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
				<ColdStartBanner />

				<section className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
					<div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
						<div className="space-y-1.5">
							<div className="flex flex-wrap items-center gap-2.5">
								<h1 className="text-2xl font-bold tracking-tight text-slate-900">
									Olá, {user?.name ?? 'usuário'}
								</h1>
								{user ? (
									<Badge variant={isAdmin ? 'admin' : 'user'} dot>
										{user.role}
									</Badge>
								) : null}
							</div>

							<p className="text-sm text-slate-600">
								Sua sessão está ativa e protegida. Acompanhe e gerencie os
								clientes cadastrados na plataforma.
							</p>
						</div>

						<div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
							<FiCheckCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
							<span>Sessão autenticada</span>
						</div>
					</div>

					{user ? (
						<dl className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
							<div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
								<dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
									<FiMail className="h-3.5 w-3.5" aria-hidden="true" />
									E-mail conectado
								</dt>
								<dd className="mt-1.5 truncate text-sm font-semibold text-slate-900">
									{user.email}
								</dd>
							</div>

							<div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
								<dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
									<FiShield className="h-3.5 w-3.5" aria-hidden="true" />
									Permissões ({USER_ROLE_LABELS[user.role]})
								</dt>
								<dd className="mt-1.5 text-sm font-semibold text-slate-900">
									{isAdmin
										? 'Visualizar, criar, editar e excluir clientes'
										: 'Visualizar, criar e editar clientes'}
								</dd>
							</div>

							<div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
								<dt className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-slate-500">
									<FiUsers className="h-3.5 w-3.5" aria-hidden="true" />
									Cadastro da conta
								</dt>
								<dd className="mt-1.5 text-sm font-semibold text-slate-900">
									{user.created_at
										? formatDate(user.created_at)
										: 'Use "Atualizar perfil" no menu superior'}
								</dd>
							</div>
						</dl>
					) : null}
				</section>

				<section
					aria-labelledby="customers-section-heading"
					className="rounded-2xl border border-dashed border-slate-300 bg-white/80 p-8 text-center"
				>
					<div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
						<FiUsers className="h-6 w-6" aria-hidden="true" />
					</div>
					<h2
						id="customers-section-heading"
						className="mt-4 text-base font-semibold text-slate-900"
					>
						Painel de clientes pronto para a Etapa 2
					</h2>
					<p className="mx-auto mt-1.5 max-w-lg text-sm text-slate-500">
						Os indicadores de resumo, filtros de busca, tabela responsiva,
						detalhes do cliente e ações de cadastro, edição e exclusão serão
						integrados nesta área.
					</p>
				</section>
			</main>
		</div>
	)
}
