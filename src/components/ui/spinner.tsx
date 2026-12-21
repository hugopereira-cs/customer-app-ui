export type SpinnerSize = 'sm' | 'md' | 'lg'

export interface SpinnerProps {
	size?: SpinnerSize
	label?: string
	className?: string
}

const SIZE_CLASSES: Record<SpinnerSize, string> = {
	sm: 'h-4 w-4 border-2',
	md: 'h-5 w-5 border-2',
	lg: 'h-8 w-8 border-[3px]',
}

export function Spinner({
	size = 'md',
	label = 'Carregando...',
	className = '',
}: SpinnerProps) {
	return (
		<span
			role="status"
			aria-live="polite"
			className={`inline-flex items-center justify-center ${className}`.trim()}
		>
			<span
				aria-hidden="true"
				className={`animate-spin rounded-full border-current border-t-transparent ${SIZE_CLASSES[size]}`}
			/>
			<span className="sr-only">{label}</span>
		</span>
	)
}
