import {
	type ReactNode,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react'
import { toast } from 'sonner'
import {
	clearAccessToken,
	refreshSessionSingleFlight,
	resetApiClientHandlers,
	setApiClientHandlers,
} from '../services/api-client'
import { authService } from '../services/auth-service'
import type {
	AuthResponse,
	LoginInput,
	RegisterInput,
	RegisterResponse,
	User,
} from '../types/auth'
import { AuthContext, type AuthContextValue } from './auth-context-instance'

const SESSION_EXPIRED_TOAST_ID = 'auth-session-expired'
const FORBIDDEN_TOAST_ID = 'auth-forbidden'

interface AuthProviderProps {
	children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
	const [user, setUser] = useState<User | null>(null)
	const [isBootstrapping, setIsBootstrapping] = useState(true)
	const [isColdStarting, setIsColdStarting] = useState(false)

	const userRef = useRef<User | null>(null)
	userRef.current = user

	useEffect(() => {
		setApiClientHandlers({
			onColdStartChange: (coldStarting) => {
				setIsColdStarting(coldStarting)
			},
			onTokenRefreshed: (authData) => {
				setUser((currentUser) => {
					if (currentUser && currentUser.id === authData.user.id) {
						return {
							...currentUser,
							...authData.user,
						}
					}

					return authData.user
				})
			},
			onSessionExpired: () => {
				if (userRef.current !== null) {
					setUser(null)
					toast.info('Sua sessão expirou. Faça login novamente.', {
						id: SESSION_EXPIRED_TOAST_ID,
					})
				}
			},
			onForbidden: () => {
				toast.error('Você não tem permissão para realizar esta ação.', {
					id: FORBIDDEN_TOAST_ID,
				})

				void refreshSessionSingleFlight().then((refreshed) => {
					if (!refreshed && userRef.current !== null) {
						setUser(null)
					}
				})
			},
		})

		return () => {
			resetApiClientHandlers()
		}
	}, [])

	useEffect(() => {
		let isActive = true

		async function bootstrapSession(): Promise<void> {
			const authData = await authService.refresh()

			if (!isActive) {
				return
			}

			setUser(authData ? authData.user : null)
			setIsBootstrapping(false)
		}

		void bootstrapSession()

		return () => {
			isActive = false
		}
	}, [])

	const login = useCallback(
		async (input: LoginInput): Promise<AuthResponse> => {
			const authData = await authService.login(input)
			setUser(authData.user)
			return authData
		},
		[],
	)

	const register = useCallback(
		async (input: RegisterInput): Promise<RegisterResponse> => {
			return authService.register(input)
		},
		[],
	)

	const logout = useCallback(async (): Promise<void> => {
		try {
			await authService.logout()
		} finally {
			clearAccessToken()
			setUser(null)
		}
	}, [])

	const refreshProfile = useCallback(async (): Promise<User> => {
		const profile = await authService.me()
		setUser(profile)
		return profile
	}, [])

	const value = useMemo<AuthContextValue>(
		() => ({
			user,
			isAuthenticated: user !== null,
			isBootstrapping,
			isColdStarting,
			login,
			register,
			logout,
			refreshProfile,
		}),
		[
			user,
			isBootstrapping,
			isColdStarting,
			login,
			register,
			logout,
			refreshProfile,
		],
	)

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
