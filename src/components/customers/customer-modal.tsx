import { type FormEvent, useEffect, useId, useState } from 'react'
import { FiAlertCircle, FiMail, FiUser } from 'react-icons/fi'
import { toast } from 'sonner'
import {
	createCustomerSchema,
	extractZodFieldErrors,
} from '../../schemas/customer-schema'
import { customerService } from '../../services/customer-service'
import type { FieldErrors } from '../../types/api'
import type { Customer } from '../../types/customer'
import { parseApiError } from '../../utils/api-error'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Modal } from '../ui/modal'

export interface CustomerModalProps {
	isOpen: boolean
	onClose: () => void
	onCreated: (customer: Customer) => void
}

export function CustomerModal({
	isOpen,
	onClose,
	onCreated,
}: CustomerModalProps) {
	const formId = useId()
	const statusSwitchId = useId()

	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [status, setStatus] = useState(true)
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
	const [formError, setFormError] = useState<string | null>(null)
	const [isSubmitting, setIsSubmitting] = useState(false)

	useEffect(() => {
		if (isOpen) {
			setName('')
			setEmail('')
			setStatus(true)
			setFieldErrors({})
			setFormError(null)
			setIsSubmitting(false)
		}
	}, [isOpen])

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

		const validation = createCustomerSchema.safeParse({ name, email, status })

		if (!validation.success) {
			setFieldErrors(extractZodFieldErrors(validation.error))
			return
		}

		setFieldErrors({})
		setIsSubmitting(true)

		try {
			const createdCustomer = await customerService.create(validation.data)
			toast.success('Cliente cadastrado com sucesso!')
			onCreated(createdCustomer)
			onClose()
		} catch (error) {
			const parsed = parseApiError(error)

			if (Object.keys(parsed.fieldErrors).length > 0) {
				setFieldErrors(parsed.fieldErrors)
			}

			if (parsed.isSessionExpired || parsed.isForbidden) {
				onClose()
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
		<Modal
			isOpen={isOpen}
			onClose={isSubmitting ? () => undefined : onClose}
			title="Novo cliente"
			description="Preencha os dados abaixo para cadastrar um novo cliente."
			closeOnBackdrop={!isSubmitting}
			closeOnEsc={!isSubmitting}
			footer={
				<>
					<Button variant="secondary" disabled={isSubmitting} onClick={onClose}>
						Cancelar
					</Button>
					<Button
						type="submit"
						form={formId}
						isLoading={isSubmitting}
						loadingText="Cadastrando..."
					>
						Cadastrar cliente
					</Button>
				</>
			}
		>
			<form
				id={formId}
				onSubmit={handleSubmit}
				noValidate
				className="space-y-5"
			>
				{formError ? (
					<div
						role="alert"
						className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
					>
						<FiAlertCircle
							className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
							aria-hidden="true"
						/>
						<span>{formError}</span>
					</div>
				) : null}

				<Input
					label="Nome completo"
					name="name"
					type="text"
					placeholder="Ex.: Maria Oliveira"
					autoComplete="name"
					required
					disabled={isSubmitting}
					value={name}
					error={fieldErrors.name}
					leftIcon={<FiUser className="h-4 w-4" />}
					onChange={(event) => {
						setName(event.target.value)
						clearFieldError('name')
						if (formError) {
							setFormError(null)
						}
					}}
				/>

				<Input
					label="E-mail"
					name="email"
					type="email"
					placeholder="cliente@empresa.com"
					autoComplete="email"
					required
					disabled={isSubmitting}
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

				<div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
					<div className="space-y-1">
						<div className="flex items-center gap-2">
							<label
								htmlFor={statusSwitchId}
								className="text-sm font-medium text-slate-800"
							>
								Status inicial
							</label>
							<Badge variant={status ? 'active' : 'inactive'} size="sm" dot>
								{status ? 'Ativo' : 'Inativo'}
							</Badge>
						</div>
						<p className="text-xs text-slate-500">
							Define se o cliente já entra ativo na base.
						</p>
					</div>

					<button
						id={statusSwitchId}
						type="button"
						role="switch"
						aria-checked={status}
						aria-label="Alternar status inicial do cliente"
						disabled={isSubmitting}
						onClick={() => setStatus((previous) => !previous)}
						className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
							status ? 'bg-indigo-600' : 'bg-slate-300'
						}`}
					>
						<span
							aria-hidden="true"
							className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition duration-200 ${
								status ? 'translate-x-5' : 'translate-x-0'
							}`}
						/>
					</button>
				</div>
			</form>
		</Modal>
	)
}
