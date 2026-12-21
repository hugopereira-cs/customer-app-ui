import { type FormEvent, useEffect, useId, useState } from 'react'
import { FiAlertCircle, FiMail } from 'react-icons/fi'
import { toast } from 'sonner'
import {
	extractZodFieldErrors,
	updateCustomerEmailSchema,
} from '../../schemas/customer-schema'
import { customerService } from '../../services/customer-service'
import type { FieldErrors } from '../../types/api'
import type { Customer } from '../../types/customer'
import { parseApiError } from '../../utils/api-error'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Modal } from '../ui/modal'

export interface EditEmailModalProps {
	customer: Customer | null
	onClose: () => void
	onUpdated: (customerId: string, updatedEmail: string) => void
}

export function EditEmailModal({
	customer,
	onClose,
	onUpdated,
}: EditEmailModalProps) {
	const formId = useId()
	const [email, setEmail] = useState('')
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
	const [formError, setFormError] = useState<string | null>(null)
	const [isSubmitting, setIsSubmitting] = useState(false)

	useEffect(() => {
		if (customer) {
			setEmail(customer.email)
			setFieldErrors({})
			setFormError(null)
			setIsSubmitting(false)
		}
	}, [customer])

	async function handleSubmit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault()

		if (!customer) {
			return
		}

		setFormError(null)

		const validation = updateCustomerEmailSchema.safeParse({ email })

		if (!validation.success) {
			setFieldErrors(extractZodFieldErrors(validation.error))
			return
		}

		setFieldErrors({})
		setIsSubmitting(true)

		try {
			await customerService.updateEmail(customer.id, validation.data)
			toast.success('E-mail do cliente atualizado com sucesso!')
			onUpdated(customer.id, validation.data.email)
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
			title="Editar e-mail do cliente"
			description="Atualize o endereço de e-mail vinculado a este cliente."
			size="sm"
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
						loadingText="Salvando..."
					>
						Salvar e-mail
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
					<div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
						<p className="text-xs font-medium uppercase tracking-wider text-slate-500">
							Cliente selecionado
						</p>
						<p className="mt-1 truncate text-sm font-semibold text-slate-900">
							{customer.name}
						</p>
						<p className="mt-0.5 truncate text-xs text-slate-500">
							Atual: {customer.email}
						</p>
					</div>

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
						label="Novo e-mail"
						name="email"
						type="email"
						placeholder="novo-email@empresa.com"
						autoComplete="email"
						required
						disabled={isSubmitting}
						value={email}
						error={fieldErrors.email}
						leftIcon={<FiMail className="h-4 w-4" />}
						onChange={(event) => {
							setEmail(event.target.value)
							if (fieldErrors.email) {
								setFieldErrors({})
							}
							if (formError) {
								setFormError(null)
							}
						}}
					/>
				</form>
			) : null}
		</Modal>
	)
}
