import { z } from 'zod'
import type { FieldErrors } from '../types/api'

export const MIN_PASSWORD_LENGTH = 6

const EMAIL_SCHEMA = z
	.string()
	.trim()
	.toLowerCase()
	.min(1, 'O e-mail é obrigatório.')
	.pipe(z.email('Informe um endereço de e-mail válido.'))

export const loginSchema = z.object({
	email: EMAIL_SCHEMA,
	password: z.string().min(1, 'A senha é obrigatória.'),
})

export const registerSchema = z.object({
	name: z.string().trim().min(1, 'O nome é obrigatório.'),
	email: EMAIL_SCHEMA,
	password: z
		.string()
		.min(1, 'A senha é obrigatória.')
		.min(
			MIN_PASSWORD_LENGTH,
			`A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
		),
})

export type LoginFormValues = z.infer<typeof loginSchema>
export type RegisterFormValues = z.infer<typeof registerSchema>

export function extractZodFieldErrors(error: z.ZodError): FieldErrors {
	const fieldErrors: FieldErrors = {}

	for (const issue of error.issues) {
		const field = issue.path[0]

		if (typeof field === 'string' && !(field in fieldErrors)) {
			fieldErrors[field] = issue.message
		}
	}

	return fieldErrors
}
