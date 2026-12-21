import { useEffect, useState } from 'react'
import { FiAlertTriangle } from 'react-icons/fi'
import { toast } from 'sonner'
import { customerService } from '../../services/customer-service'
import type { Customer } from '../../types/customer'
import { parseApiError } from '../../utils/api-error'
import { Button } from '../ui/button'
import { Modal } from '../ui/modal'

export interface DeleteCustomerModalProps {
	customer: Customer | null
	onClose: () => void
	onDeleted: (customerId: string) => void
}

export function DeleteCustomerModal({
	customer,
	onClose,
	onDeleted,
}: DeleteCustomerModalProps) {
	const [isDeleting, setIsDeleting] = useState(false)
	const [errorMessage, setErrorMessage] = useState<string | null>(null)

	useEffect(() => {
		if (customer) {
			setErrorMessage(null)
			setIsDeleting(false)
		}
	}, [customer])

	async function handleConfirmDelete() {
		if (!customer) {
			return
		}

		setIsDeleting(true)
		setErrorMessage(null)

		try {
			await customerService.remove(customer.id)
			toast.success('Cliente excluído com sucesso!')
			onDeleted(customer.id)
			onClose()
		} catch (error) {
			const parsed = parseApiError(error)

			if (parsed.isForbidden || parsed.isSessionExpired) {
				onClose()
			} else if (parsed.isRateLimited) {
				setErrorMessage(parsed.message)
				toast.warning(parsed.message)
			} else {
				setErrorMessage(parsed.message)
				toast.error(parsed.message)
			}
		} finally {
			setIsDeleting(false)
		}
	}

	return (
		<Modal
			isOpen={customer !== null}
			onClose={isDeleting ? () => undefined : onClose}
			title="Excluir cliente"
			description="Esta ação é permanente e não poderá ser desfeita."
			size="sm"
			closeOnBackdrop={!isDeleting}
			closeOnEsc={!isDeleting}
			footer={
				<>
					<Button variant="secondary" disabled={isDeleting} onClick={onClose}>
						Cancelar
					</Button>
					<Button
						variant="danger"
						isLoading={isDeleting}
						loadingText="Excluindo..."
						onClick={() => void handleConfirmDelete()}
					>
						Confirmar exclusão
					</Button>
				</>
			}
		>
			{customer ? (
				<div className="space-y-4">
					<div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/80 p-4">
						<FiAlertTriangle
							className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
							aria-hidden="true"
						/>
						<div className="min-w-0 text-sm text-rose-950">
							<p>
								Tem certeza de que deseja excluir permanentemente o cliente{' '}
								<strong className="font-semibold">{customer.name}</strong>?
							</p>
							<p className="mt-1 truncate text-xs text-rose-700">
								{customer.email}
							</p>
						</div>
					</div>

					{errorMessage ? (
						<p role="alert" className="text-xs font-medium text-rose-600">
							{errorMessage}
						</p>
					) : null}
				</div>
			) : null}
		</Modal>
	)
}
