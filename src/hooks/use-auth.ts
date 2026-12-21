import { useContext } from 'react'
import {
	AuthContext,
	type AuthContextValue,
} from '../contexts/auth-context-instance'

export function useAuth(): AuthContextValue {
	const context = useContext(AuthContext)

	if (!context) {
		throw new Error('useAuth deve ser utilizado dentro de um AuthProvider.')
	}

	return context
}
