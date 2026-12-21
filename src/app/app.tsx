import { Toaster } from 'sonner'
import { AuthProvider } from '../contexts/auth-context'
import { AppRouter } from './router'

export function App() {
	return (
		<AuthProvider>
			<AppRouter />
			<Toaster position="top-right" richColors closeButton />
		</AuthProvider>
	)
}
