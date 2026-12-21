import { useAuth } from '../../hooks/use-auth'
import { Spinner } from '../ui/spinner'

const COLD_START_MESSAGE =
	'Conectando ao servidor... Na primeira requisição após inatividade, isso pode levar até 50 segundos.'

export interface ColdStartBannerProps {
	isVisible?: boolean
	className?: string
}

export function ColdStartBanner({
	isVisible,
	className = '',
}: ColdStartBannerProps) {
	const { isColdStarting } = useAuth()
	const shouldDisplay = isVisible ?? isColdStarting

	if (!shouldDisplay) {
		return null
	}

	return (
		<div
			role="status"
			aria-live="polite"
			className={`flex items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-xs ${className}`.trim()}
		>
			<Spinner
				size="sm"
				label="Conectando ao servidor"
				className="shrink-0 text-amber-600"
			/>
			<p className="leading-snug">{COLD_START_MESSAGE}</p>
		</div>
	)
}
