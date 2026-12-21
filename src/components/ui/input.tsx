import {
	type InputHTMLAttributes,
	type ReactNode,
	type Ref,
	useId,
	useState,
} from 'react'
import { FiEye, FiEyeOff } from 'react-icons/fi'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
	label: string
	error?: string
	helperText?: string
	leftIcon?: ReactNode
	rightElement?: ReactNode
	showPasswordToggle?: boolean
	ref?: Ref<HTMLInputElement>
}

export function Input({
	label,
	error,
	helperText,
	leftIcon,
	rightElement,
	showPasswordToggle,
	id,
	type = 'text',
	className = '',
	required,
	disabled,
	ref,
	...props
}: InputProps) {
	const generatedId = useId()
	const inputId = id ?? generatedId
	const errorId = `${inputId}-error`
	const helperId = `${inputId}-helper`
	const [isPasswordVisible, setIsPasswordVisible] = useState(false)

	const isPasswordField = type === 'password'
	const canTogglePassword = showPasswordToggle ?? isPasswordField
	const resolvedType =
		isPasswordField && canTogglePassword && isPasswordVisible ? 'text' : type

	const describedByIds = [
		error ? errorId : null,
		helperText && !error ? helperId : null,
	]
		.filter(Boolean)
		.join(' ')

	const hasRightAdornment = Boolean(rightElement) || canTogglePassword

	return (
		<div className="w-full space-y-1.5">
			<label
				htmlFor={inputId}
				className="block text-sm font-medium text-slate-700"
			>
				{label}
				{required ? (
					<span aria-hidden="true" className="ml-0.5 text-rose-600">
						*
					</span>
				) : null}
			</label>

			<div className="relative">
				{leftIcon ? (
					<span
						aria-hidden="true"
						className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400"
					>
						{leftIcon}
					</span>
				) : null}

				<input
					ref={ref}
					id={inputId}
					type={resolvedType}
					required={required}
					disabled={disabled}
					aria-invalid={Boolean(error)}
					aria-describedby={describedByIds || undefined}
					className={`block h-10 w-full rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400 transition-colors duration-150 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 ${
						leftIcon ? 'pl-10' : 'pl-3.5'
					} ${hasRightAdornment ? 'pr-10' : 'pr-3.5'} ${
						error
							? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20'
							: 'border-slate-300 hover:border-slate-400 focus:border-indigo-500 focus:ring-indigo-500/20'
					} ${className}`.trim()}
					{...props}
				/>

				{canTogglePassword ? (
					<button
						type="button"
						disabled={disabled}
						onClick={() => setIsPasswordVisible((previous) => !previous)}
						aria-label={isPasswordVisible ? 'Ocultar senha' : 'Mostrar senha'}
						className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3 text-slate-400 transition-colors hover:text-slate-600 focus-visible:text-indigo-600 focus-visible:outline-none disabled:cursor-not-allowed"
					>
						{isPasswordVisible ? (
							<FiEyeOff className="h-4 w-4" aria-hidden="true" />
						) : (
							<FiEye className="h-4 w-4" aria-hidden="true" />
						)}
					</button>
				) : rightElement ? (
					<div className="absolute inset-y-0 right-0 flex items-center pr-3">
						{rightElement}
					</div>
				) : null}
			</div>

			{error ? (
				<p
					id={errorId}
					role="alert"
					className="text-xs font-medium text-rose-600"
				>
					{error}
				</p>
			) : helperText ? (
				<p id={helperId} className="text-xs text-slate-500">
					{helperText}
				</p>
			) : null}
		</div>
	)
}
