import { type FormEvent, useEffect, useId, useMemo, useState } from 'react'
import { FiAlertCircle, FiMail, FiUser } from 'react-icons/fi'
import { toast } from 'sonner'
import {
	extractZodFieldErrors,
	updateCustomerSchema,
} from '../../schemas/customer-schema'
import { customerService } from '../../services/customer-service'
import type { FieldErrors } from '../../types/api'
import type { Customer, UpdateCustomerInput } from '../../types/customer'
import { parseApiError } from '../../utils/api-error'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Modal } from '../ui/modal'
import { Switch } from '../ui/switch'

export interface EditCustomerModalProps {
	customer: Customer | null
	onClose: () => void
	onUpdated: (updatedCustomer: Customer) => void
}

function buildPartialUpdatePayload(
	customer: Customer,
	values: { name: string; email: string; status: boolean },
): UpdateCustomerInput {
	const payload: UpdateCustomerInput = {}

	if (values.name.trim() !== customer.name.trim()) {
		payload.name = values.name
	}

	if (
		values.email.trim().toLowerCase() !== customer.email.trim().toLowerCase()
	) {
		payload.email = values.email
	}

	if (values.status !== customer.status) {
		payload.status = values.status
	}

	return payload
}

export function EditCustomerModal({
	customer,
	onClose,
	onUpdated,
}: EditCustomerModalProps) {
	const formId = useId()
	const statusSwitchId = useId()

	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [status, setStatus] = useState(true)
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
	const [formError, setFormError] = useState<string | null>(null)
	const [isSubmitting, setIsSubmitting] = useState(false)

	useEffect(() => {
		if (customer) {
			setName(customer.name)
			setEmail(customer.email)
			setStatus(customer.status)
			setFieldErrors({})
			setFormError(null)
			setIsSubmitting(false)
		}
	}, [customer])

	const pendingPayload = useMemo(() => {
		if (!customer) {
			return {}
		}

		return buildPartialUpdatePayload(customer, { name, email, status })
	}, [customer, name, email, status])

	const hasChanges = Object.keys(pendingPayload).length > 0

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

		if (!customer || !hasChanges) {
			return
		}

		setFormError(null)

		const validation = updateCustomerSchema.safeParse(pendingPayload)

		if (!validation.success) {
			const nextFieldErrors = extractZodFieldErrors(validation.error)

			if (Object.keys(nextFieldErrors).length > 0) {
				setFieldErrors(nextFieldErrors)
			} else {
				setFormError(
					validation.error.issues[0]?.message ??
						'Altere ao menos um campo para salvar.',
				)
			}
			return
		}

		setFieldErrors({})
		setIsSubmitting(true)

		try {
			const updatedCustomer = await customerService.update(
				customer.id,
				validation.data,
			)
			toast.success('Cliente atualizado com sucesso!')
			onUpdated(updatedCustomer)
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
			isOpen={customer !== null}
			onClose={isSubmitting ? () => undefined : onClose}
			title="Editar cliente"
			description="Atualize nome, e-mail ou status. Apenas os campos modificados serão enviados."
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
						disabled={!hasChanges}
						isLoading={isSubmitting}
						loadingText="Salvando..."
					>
						Salvar alterações
					</Button>
				</>
			}
		>
			{customer ? (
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
									Status do cliente
								</label>
								<Badge variant={status ? 'active' : 'inactive'} size="sm" dot>
									{status ? 'Ativo' : 'Inativo'}
								</Badge>
							</div>
							<p className="text-xs text-slate-500">
								Define se o cliente permanece ativo ou inativo na base.
							</p>
						</div>

						<Switch
							id={statusSwitchId}
							checked={status}
							ariaLabel="Alternar status do cliente"
							disabled={isSubmitting}
							onChange={(nextStatus) => {
								setStatus(nextStatus)
								clearFieldError('status')
								if (formError) {
									setFormError(null)
								}
							}}
						/>
					</div>
				</form>
			) : null}
		</Modal>
	)
}
