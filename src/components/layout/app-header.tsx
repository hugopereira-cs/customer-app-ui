import { FiUsers } from 'react-icons/fi'
import { Link } from 'react-router'
import { USER_ROLE_LABELS, USER_ROLES } from '../../constants/roles'
import { useAuth } from '../../hooks/use-auth'
import { Badge } from '../ui/badge'
import { UserMenu } from './user-menu'

export function AppHeader() {
	const { user } = useAuth()
	const isAdmin = user?.role === USER_ROLES.ADMIN

	return (
		<header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/90 backdrop-blur-md">
			<div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
				<Link
					to="/"
					className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
				>
					<span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
						<FiUsers className="h-5 w-5" aria-hidden="true" />
					</span>

					<div className="leading-tight">
						<span className="block text-sm font-bold tracking-tight text-slate-900 sm:text-base">
							Customer App
						</span>
						<span className="hidden text-xs text-slate-500 sm:block">
							Gestão de clientes
						</span>
					</div>
				</Link>

				{user ? (
					<div className="flex items-center gap-3">
						<Badge
							variant={isAdmin ? 'admin' : 'user'}
							dot
							className="hidden sm:inline-flex"
						>
							{user.role}
						</Badge>

						<span className="sr-only">
							Papel atual: {USER_ROLE_LABELS[user.role]}
						</span>

						<UserMenu />
					</div>
				) : null}
			</div>
		</header>
	)
}
