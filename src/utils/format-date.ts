const EMPTY_DATE_FALLBACK = '—'

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
	dateStyle: 'short',
	timeStyle: 'short',
})

const DATE_ONLY_FORMATTER = new Intl.DateTimeFormat('pt-BR', {
	dateStyle: 'short',
})

function parseDateValue(value: string | Date | null | undefined): Date | null {
	if (!value) {
		return null
	}

	const parsed = value instanceof Date ? value : new Date(value)

	if (Number.isNaN(parsed.getTime())) {
		return null
	}

	return parsed
}

export function formatDate(value: string | Date | null | undefined): string {
	const parsed = parseDateValue(value)

	if (!parsed) {
		return EMPTY_DATE_FALLBACK
	}

	return DATE_TIME_FORMATTER.format(parsed)
}

export function formatDateOnly(
	value: string | Date | null | undefined,
): string {
	const parsed = parseDateValue(value)

	if (!parsed) {
		return EMPTY_DATE_FALLBACK
	}

	return DATE_ONLY_FORMATTER.format(parsed)
}
