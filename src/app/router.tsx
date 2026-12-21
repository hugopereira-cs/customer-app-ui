import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { ProtectedRoute } from '../components/layout/protected-route'
import { PublicOnlyRoute } from '../components/layout/public-only-route'
import { CustomersPage } from '../pages/customers-page'
import { LoginPage } from '../pages/login-page'
import { RegisterPage } from '../pages/register-page'

export function AppRouter() {
	return (
		<BrowserRouter>
			<Routes>
				<Route element={<PublicOnlyRoute />}>
					<Route path="/login" element={<LoginPage />} />
					<Route path="/register" element={<RegisterPage />} />
				</Route>

				<Route element={<ProtectedRoute />}>
					<Route path="/" element={<CustomersPage />} />
				</Route>

				<Route path="*" element={<Navigate to="/" replace />} />
			</Routes>
		</BrowserRouter>
	)
}
