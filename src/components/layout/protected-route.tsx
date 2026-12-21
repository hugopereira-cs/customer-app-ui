import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from '../../hooks/use-auth'
import { Spinner } from '../ui/spinner'
import { ColdStartBanner } from './cold-start-banner'

export interface ProtectedRouteProps {
	children?: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
	const { isAuthenticated, isBootstrapping } = useAuth()
	const location = useLocation()

	if (isBootstrapping) {
		return (
			<div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
				<div className="w-full max-w-md space-y-5 text-center">
					<div className="flex flex-col items-center gap-3 rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
						<Spinner
							size="lg"
							label="Verificando sessão"
							className="text-indigo-600"
						/>
						<div className="space-y-1">
							<p className="text-sm font-semibold text-slate-900">
								Verificando sua sessão
							</p>
							<p className="text-xs text-slate-500">
								Aguarde um momento enquanto restauramos seu acesso.
							</p>
						</div>
					</div>

					<ColdStartBanner />
				</div>
			</div>
		)
	}

	if (!isAuthenticated) {
		return <Navigate to="/login" replace state={{ from: location }} />
	}

	return children ?? <Outlet />
}
