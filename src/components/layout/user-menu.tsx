import { useEffect, useId, useRef, useState } from 'react'
import {
	FiCalendar,
	FiChevronDown,
	FiLogOut,
	FiMail,
	FiRefreshCw,
} from 'react-icons/fi'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { USER_ROLE_LABELS, USER_ROLES } from '../../constants/roles'
import { useAuth } from '../../hooks/use-auth'
import { parseApiError } from '../../utils/api-error'
import { formatDate } from '../../utils/format-date'
import { Badge } from '../ui/badge'

function getUserInitials(name: string): string {
	const parts = name.trim().split(/\s+/).filter(Boolean)

	if (parts.length === 0) {
		return 'U'
	}

	if (parts.length === 1) {
		return parts[0].slice(0, 2).toUpperCase()
	}

	return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function UserMenu() {
	const { user, logout, refreshProfile } = useAuth()
	const navigate = useNavigate()
	const [isOpen, setIsOpen] = useState(false)
	const [isRefreshing, setIsRefreshing] = useState(false)
	const [isLoggingOut, setIsLoggingOut] = useState(false)
	const containerRef = useRef<HTMLDivElement>(null)
	const menuId = useId()

	useEffect(() => {
		if (!isOpen) {
			return
		}

		function handleClickOutside(event: MouseEvent) {
			if (
				containerRef.current &&
				!containerRef.current.contains(event.target as Node)
			) {
				setIsOpen(false)
			}
		}

		function handleKeyDown(event: KeyboardEvent) {
			if (event.key === 'Escape') {
				setIsOpen(false)
			}
		}

		document.addEventListener('mousedown', handleClickOutside)
		window.addEventListener('keydown', handleKeyDown)

		return () => {
			document.removeEventListener('mousedown', handleClickOutside)
			window.removeEventListener('keydown', handleKeyDown)
		}
	}, [isOpen])

	if (!user) {
		return null
	}

	const isAdmin = user.role === USER_ROLES.ADMIN
	const initials = getUserInitials(user.name)

	async function handleRefreshProfile() {
		setIsRefreshing(true)

		try {
			await refreshProfile()
			toast.success('Perfil atualizado com sucesso.')
		} catch (error) {
			const parsed = parseApiError(error)

			if (!parsed.isSessionExpired && !parsed.isForbidden) {
				toast.error(parsed.message)
			}
		} finally {
			setIsRefreshing(false)
		}
	}

	async function handleLogout() {
		setIsLoggingOut(true)

		try {
			await logout()
			toast.success('Você saiu da sua conta.')
		} catch {
			toast.info('Sessão encerrada localmente.')
		} finally {
			setIsOpen(false)
			setIsLoggingOut(false)
			navigate('/login', { replace: true })
		}
	}

	return (
		<div ref={containerRef} className="relative">
			<button
				type="button"
				aria-expanded={isOpen}
				aria-haspopup="menu"
				aria-controls={menuId}
				onClick={() => setIsOpen((previous) => !previous)}
				className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1.5 pr-2.5 pl-1.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
			>
				<span
					aria-hidden="true"
					className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-xs font-semibold text-white"
				>
					{initials}
				</span>

				<span className="hidden max-w-36 truncate text-sm font-medium text-slate-800 sm:block">
					{user.name}
				</span>

				<FiChevronDown
					aria-hidden="true"
					className={`h-4 w-4 text-slate-400 transition-transform duration-150 ${
						isOpen ? 'rotate-180' : ''
					}`}
				/>
			</button>

			{isOpen ? (
				<div
					id={menuId}
					role="menu"
					aria-label="Menu do usuário"
					className="absolute right-0 mt-2 w-72 origin-top-right rounded-2xl border border-slate-200 bg-white p-2 shadow-lg ring-1 ring-slate-900/5"
				>
					<div className="rounded-xl bg-slate-50/90 p-3">
						<div className="flex items-start justify-between gap-2">
							<div className="min-w-0">
								<p className="truncate text-sm font-semibold text-slate-900">
									{user.name}
								</p>
								<p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
									<FiMail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
									<span className="truncate">{user.email}</span>
								</p>
							</div>

							<Badge
								variant={isAdmin ? 'admin' : 'user'}
								size="sm"
								className="shrink-0"
							>
								{user.role}
							</Badge>
						</div>

						<div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200/80 pt-2 text-xs text-slate-500">
							<span>Perfil: {USER_ROLE_LABELS[user.role]}</span>
							{user.created_at ? (
								<span className="inline-flex items-center gap-1">
									<FiCalendar className="h-3 w-3" aria-hidden="true" />
									{formatDate(user.created_at)}
								</span>
							) : null}
						</div>
					</div>

					<div className="mt-2 space-y-1">
						<button
							type="button"
							role="menuitem"
							disabled={isRefreshing || isLoggingOut}
							onClick={() => void handleRefreshProfile()}
							className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:cursor-not-allowed disabled:opacity-60"
						>
							<FiRefreshCw
								aria-hidden="true"
								className={`h-4 w-4 text-slate-500 ${
									isRefreshing ? 'animate-spin' : ''
								}`}
							/>
							<span>
								{isRefreshing ? 'Atualizando perfil...' : 'Atualizar perfil'}
							</span>
						</button>

						<div className="my-1 border-t border-slate-100" />

						<button
							type="button"
							role="menuitem"
							disabled={isLoggingOut || isRefreshing}
							onClick={() => void handleLogout()}
							className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-600 transition-colors hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 disabled:cursor-not-allowed disabled:opacity-60"
						>
							<FiLogOut aria-hidden="true" className="h-4 w-4" />
							<span>{isLoggingOut ? 'Saindo...' : 'Sair da conta'}</span>
						</button>
					</div>
				</div>
			) : null}
		</div>
	)
}
