import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Spinner } from './spinner'

export type ButtonVariant =
	| 'primary'
	| 'secondary'
	| 'ghost'
	| 'danger'
	| 'danger-ghost'
export type ButtonSize = 'sm' | 'md' | 'lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
	variant?: ButtonVariant
	size?: ButtonSize
	isLoading?: boolean
	loadingText?: string
	fullWidth?: boolean
	leftIcon?: ReactNode
	rightIcon?: ReactNode
	ref?: Ref<HTMLButtonElement>
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
	primary:
		'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700 active:bg-indigo-800 focus-visible:ring-indigo-600',
	secondary:
		'border border-slate-300 bg-white text-slate-700 shadow-xs hover:bg-slate-50 hover:text-slate-900 active:bg-slate-100 focus-visible:ring-indigo-600',
	ghost:
		'bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200/70 focus-visible:ring-indigo-600',
	danger:
		'bg-rose-600 text-white shadow-xs hover:bg-rose-700 active:bg-rose-800 focus-visible:ring-rose-600',
	'danger-ghost':
		'bg-transparent text-rose-600 hover:bg-rose-50 hover:text-rose-700 active:bg-rose-100/80 focus-visible:ring-rose-600',
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
	sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg',
	md: 'h-10 px-4 text-sm gap-2 rounded-lg',
	lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
}

export function Button({
	variant = 'primary',
	size = 'md',
	isLoading = false,
	loadingText,
	fullWidth = false,
	leftIcon,
	rightIcon,
	disabled,
	type = 'button',
	children,
	className = '',
	ref,
	...props
}: ButtonProps) {
	const isDisabled = disabled || isLoading

	return (
		<button
			ref={ref}
			type={type}
			disabled={isDisabled}
			aria-busy={isLoading || undefined}
			className={`inline-flex cursor-pointer items-center justify-center font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`.trim()}
			{...props}
		>
			{isLoading ? (
				<>
					<Spinner size="sm" label={loadingText ?? 'Carregando...'} />
					<span>{loadingText ?? children}</span>
				</>
			) : (
				<>
					{leftIcon ? <span aria-hidden="true">{leftIcon}</span> : null}
					<span>{children}</span>
					{rightIcon ? <span aria-hidden="true">{rightIcon}</span> : null}
				</>
			)}
		</button>
	)
}
