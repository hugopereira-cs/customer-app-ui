import type { ReactNode } from 'react'

export type BadgeVariant = 'user' | 'admin' | 'active' | 'inactive' | 'neutral'
export type BadgeSize = 'sm' | 'md'

export interface BadgeProps {
	variant?: BadgeVariant
	size?: BadgeSize
	dot?: boolean
	children: ReactNode
	className?: string
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
	admin: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
	user: 'bg-sky-50 text-sky-700 ring-sky-600/20',
	active: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
	inactive: 'bg-rose-50 text-rose-700 ring-rose-600/20',
	neutral: 'bg-slate-100 text-slate-700 ring-slate-600/15',
}

const DOT_CLASSES: Record<BadgeVariant, string> = {
	admin: 'bg-indigo-600',
	user: 'bg-sky-600',
	active: 'bg-emerald-600',
	inactive: 'bg-rose-500',
	neutral: 'bg-slate-500',
}

const SIZE_CLASSES: Record<BadgeSize, string> = {
	sm: 'px-2 py-0.5 text-xs',
	md: 'px-2.5 py-1 text-xs',
}

export function Badge({
	variant = 'neutral',
	size = 'md',
	dot = false,
	children,
	className = '',
}: BadgeProps) {
	return (
		<span
			className={`inline-flex items-center gap-1.5 rounded-full font-semibold tracking-wide ring-1 ring-inset ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`.trim()}
		>
			{dot ? (
				<span
					aria-hidden="true"
					className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[variant]}`}
				/>
			) : null}
			{children}
		</span>
	)
}
