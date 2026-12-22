import { z } from 'zod'

export { extractZodFieldErrors } from './auth-schema'

const CUSTOMER_NAME_SCHEMA = z
	.string('O nome é obrigatório.')
	.trim()
	.min(1, 'O nome é obrigatório.')

const CUSTOMER_EMAIL_SCHEMA = z
	.string('O e-mail é obrigatório.')
	.trim()
	.toLowerCase()
	.min(1, 'O e-mail é obrigatório.')
	.pipe(z.email('Informe um endereço de e-mail válido.'))

export const createCustomerSchema = z.object({
	name: CUSTOMER_NAME_SCHEMA,
	email: CUSTOMER_EMAIL_SCHEMA,
	status: z.boolean().default(true),
})

export const updateCustomerSchema = z
	.object({
		name: CUSTOMER_NAME_SCHEMA.optional(),
		email: CUSTOMER_EMAIL_SCHEMA.optional(),
		status: z.boolean('Informe um status válido.').optional(),
	})
	.refine(
		(data) =>
			data.name !== undefined ||
			data.email !== undefined ||
			data.status !== undefined,
		{
			message: 'Altere ao menos um campo (nome, e-mail ou status) para salvar.',
		},
	)

export type CreateCustomerFormInput = z.input<typeof createCustomerSchema>
export type CreateCustomerFormValues = z.output<typeof createCustomerSchema>
export type UpdateCustomerFormValues = z.output<typeof updateCustomerSchema>
