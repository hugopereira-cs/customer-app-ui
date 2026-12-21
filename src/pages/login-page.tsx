import { type FormEvent, useState } from 'react'
import { FiAlertCircle, FiLock, FiMail, FiUsers } from 'react-icons/fi'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { ColdStartBanner } from '../components/layout/cold-start-banner'
import { Button } from '../components/ui/button'
import { Input } from '../components/ui/input'
import { AUTH_ROUTES } from '../constants/api'
import { useAuth } from '../hooks/use-auth'
import { extractZodFieldErrors, loginSchema } from '../schemas/auth-schema'
import type { FieldErrors } from '../types/api'
import { parseApiError } from '../utils/api-error'

interface LoginLocationState {
	prefilledEmail?: string
	from?: {
		pathname?: string
	}
}

export function LoginPage() {
	const { login } = useAuth()
	const navigate = useNavigate()
	const location = useLocation()
	const locationState = (location.state as LoginLocationState | null) ?? null
	const prefilledEmail = locationState?.prefilledEmail ?? ''

	const [email, setEmail] = useState(prefilledEmail)
	const [password, setPassword] = useState('')
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
	const [formError, setFormError] = useState<string | null>(null)
	const [isSubmitting, setIsSubmitting] = useState(false)

	function clearFieldError(field: string) {
		setFieldErrors((previous) => {
			if (!(field in previous)) {
				return previous
			}

			const next = { ...previous }
			delete next[field]
			return next
		})
	}

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()
		setFormError(null)

		const validation = loginSchema.safeParse({ email, password })

		if (!validation.success) {
			setFieldErrors(extractZodFieldErrors(validation.error))
			return
		}

		setFieldErrors({})
		setIsSubmitting(true)

		try {
			await login(validation.data)
			toast.success('Login realizado com sucesso!')

			const redirectPath = locationState?.from?.pathname
			const targetPath =
				redirectPath?.startsWith('/') &&
				redirectPath !== '/login' &&
				redirectPath !== '/register'
					? redirectPath
					: '/'

			navigate(targetPath, { replace: true })
		} catch (error) {
			const parsed = parseApiError(error, { route: AUTH_ROUTES.LOGIN })

			if (Object.keys(parsed.fieldErrors).length > 0) {
				setFieldErrors(parsed.fieldErrors)
			}

			if (parsed.isInvalidCredentials) {
				setFormError(parsed.message)
				toast.error(parsed.message)
			} else if (parsed.isRateLimited) {
				setFormError(parsed.message)
				toast.warning(parsed.message)
			} else {
				setFormError(parsed.message)
				toast.error(parsed.message)
			}
		} finally {
			setIsSubmitting(false)
		}
	}

	return (
		<div className="flex min-h-screen flex-col justify-center bg-gradient-to-b from-indigo-50/70 via-slate-50 to-slate-50 px-4 py-10 sm:px-6">
			<div className="mx-auto w-full max-w-md space-y-6">
				<div className="flex flex-col items-center text-center">
					<span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-sm">
						<FiUsers className="h-6 w-6" aria-hidden="true" />
					</span>
					<h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
						Entrar no Customer App
					</h1>
					<p className="mt-1.5 text-sm text-slate-600">
						Acesse sua conta para gerenciar clientes com segurança.
					</p>
				</div>

				<ColdStartBanner />

				<main className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8">
					{prefilledEmail ? (
						<div className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50/80 px-4 py-3 text-xs font-medium text-indigo-900">
							Conta criada! Seu e-mail já foi preenchido — informe sua senha
							para entrar.
						</div>
					) : null}

					{formError ? (
						<div
							role="alert"
							className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
						>
							<FiAlertCircle
								className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
								aria-hidden="true"
							/>
							<span>{formError}</span>
						</div>
					) : null}

					<form onSubmit={handleSubmit} noValidate className="space-y-5">
						<Input
							label="E-mail"
							name="email"
							type="email"
							placeholder="voce@empresa.com"
							autoComplete="email"
							required
							value={email}
							error={fieldErrors.email}
							leftIcon={<FiMail className="h-4 w-4" />}
							onChange={(event) => {
								setEmail(event.target.value)
								clearFieldError('email')
								if (formError) {
									setFormError(null)
								}
							}}
						/>

						<Input
							label="Senha"
							name="password"
							type="password"
							placeholder="Digite sua senha"
							autoComplete="current-password"
							required
							value={password}
							error={fieldErrors.password}
							leftIcon={<FiLock className="h-4 w-4" />}
							onChange={(event) => {
								setPassword(event.target.value)
								clearFieldError('password')
								if (formError) {
									setFormError(null)
								}
							}}
						/>

						<Button
							type="submit"
							size="lg"
							fullWidth
							isLoading={isSubmitting}
							loadingText="Entrando..."
						>
							Entrar
						</Button>
					</form>

					<p className="mt-6 text-center text-sm text-slate-600">
						Ainda não tem uma conta?{' '}
						<Link
							to="/register"
							className="font-semibold text-indigo-600 transition-colors hover:text-indigo-700 focus-visible:rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2"
						>
							Criar conta
						</Link>
					</p>
				</main>
			</div>
		</div>
	)
}
