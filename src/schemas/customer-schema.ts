import { z } from 'zod'

export { extractZodFieldErrors } from './auth-schema'

const CUSTOMER_EMAIL_SCHEMA = z
	.string()
	.trim()
	.toLowerCase()
	.min(1, 'O e-mail é obrigatório.')
	.pipe(z.email('Informe um endereço de e-mail válido.'))

export const createCustomerSchema = z.object({
	name: z.string().trim().min(1, 'O nome é obrigatório.'),
	email: CUSTOMER_EMAIL_SCHEMA,
	status: z.boolean().default(true),
})

export const updateCustomerEmailSchema = z.object({
	email: CUSTOMER_EMAIL_SCHEMA,
})

export type CreateCustomerFormInput = z.input<typeof createCustomerSchema>
export type CreateCustomerFormValues = z.output<typeof createCustomerSchema>
export type UpdateCustomerEmailFormValues = z.infer<
	typeof updateCustomerEmailSchema
>
