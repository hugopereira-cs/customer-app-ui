export type SwitchSize = 'sm' | 'md'

export interface SwitchProps {
	id?: string
	checked: boolean
	onChange: (checked: boolean) => void
	ariaLabel: string
	disabled?: boolean
	isLoading?: boolean
	size?: SwitchSize
	className?: string
}

const TRACK_SIZE_CLASSES: Record<SwitchSize, string> = {
	sm: 'h-5 w-9',
	md: 'h-6 w-11',
}

const THUMB_SIZE_CLASSES: Record<SwitchSize, string> = {
	sm: 'h-4 w-4',
	md: 'h-5 w-5',
}

const THUMB_TRANSLATE_CLASSES: Record<SwitchSize, string> = {
	sm: 'translate-x-4',
	md: 'translate-x-5',
}

export function Switch({
	id,
	checked,
	onChange,
	ariaLabel,
	disabled = false,
	isLoading = false,
	size = 'md',
	className = '',
}: SwitchProps) {
	const isDisabled = disabled || isLoading

	return (
		<button
			id={id}
			type="button"
			role="switch"
			aria-checked={checked}
			aria-label={ariaLabel}
			aria-busy={isLoading || undefined}
			disabled={isDisabled}
			onClick={() => onChange(!checked)}
			className={`relative inline-flex shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${TRACK_SIZE_CLASSES[size]} ${
				checked ? 'bg-indigo-600' : 'bg-slate-300'
			} ${className}`.trim()}
		>
			<span
				aria-hidden="true"
				className={`pointer-events-none flex transform items-center justify-center rounded-full bg-white shadow-xs transition duration-200 ${THUMB_SIZE_CLASSES[size]} ${
					checked ? THUMB_TRANSLATE_CLASSES[size] : 'translate-x-0'
				}`}
			>
				{isLoading ? (
					<span className="h-2.5 w-2.5 animate-spin rounded-full border-[1.5px] border-indigo-600 border-t-transparent" />
				) : null}
			</span>
		</button>
	)
}
