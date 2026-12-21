import { type ReactNode, useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { FiX } from 'react-icons/fi'

export type ModalSize = 'sm' | 'md' | 'lg'

export interface ModalProps {
	isOpen: boolean
	onClose: () => void
	title: string
	description?: string
	size?: ModalSize
	children: ReactNode
	footer?: ReactNode
	closeOnBackdrop?: boolean
	closeOnEsc?: boolean
}

const SIZE_CLASSES: Record<ModalSize, string> = {
	sm: 'max-w-md',
	md: 'max-w-lg',
	lg: 'max-w-2xl',
}

export function Modal({
	isOpen,
	onClose,
	title,
	description,
	size = 'md',
	children,
	footer,
	closeOnBackdrop = true,
	closeOnEsc = true,
}: ModalProps) {
	const titleId = useId()
	const descriptionId = useId()
	const dialogRef = useRef<HTMLDivElement>(null)
	const onCloseRef = useRef(onClose)
	const closeOnEscRef = useRef(closeOnEsc)
	onCloseRef.current = onClose
	closeOnEscRef.current = closeOnEsc

	useEffect(() => {
		if (!isOpen) {
			return
		}

		const previouslyFocused = document.activeElement as HTMLElement | null
		const previousOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'

		dialogRef.current?.focus()

		function handleKeyDown(event: KeyboardEvent) {
			if (closeOnEscRef.current && event.key === 'Escape') {
				onCloseRef.current()
			}
		}

		window.addEventListener('keydown', handleKeyDown)

		return () => {
			document.body.style.overflow = previousOverflow
			window.removeEventListener('keydown', handleKeyDown)
			previouslyFocused?.focus()
		}
	}, [isOpen])

	if (!isOpen) {
		return null
	}

	return createPortal(
		<div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
			<button
				type="button"
				tabIndex={-1}
				aria-label="Fechar janela"
				onClick={closeOnBackdrop ? onClose : undefined}
				className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px] transition-opacity"
			/>

			<div
				ref={dialogRef}
				role="dialog"
				aria-modal="true"
				aria-labelledby={titleId}
				aria-describedby={description ? descriptionId : undefined}
				tabIndex={-1}
				className={`relative z-10 w-full ${SIZE_CLASSES[size]} rounded-2xl border border-slate-200 bg-white shadow-xl outline-none`}
			>
				<div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
					<div className="space-y-1">
						<h2 id={titleId} className="text-lg font-semibold text-slate-900">
							{title}
						</h2>
						{description ? (
							<p id={descriptionId} className="text-sm text-slate-500">
								{description}
							</p>
						) : null}
					</div>

					<button
						type="button"
						onClick={onClose}
						aria-label="Fechar modal"
						className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
					>
						<FiX className="h-5 w-5" aria-hidden="true" />
					</button>
				</div>

				<div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>

				{footer ? (
					<div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50/70 px-6 py-4 rounded-b-2xl">
						{footer}
					</div>
				) : null}
			</div>
		</div>,
		document.body,
	)
}
