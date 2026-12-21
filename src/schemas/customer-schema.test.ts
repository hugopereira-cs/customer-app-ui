import { describe, expect, it } from 'vitest'
import {
	createCustomerSchema,
	extractZodFieldErrors,
	updateCustomerEmailSchema,
} from './customer-schema'

describe('customer-schema', () => {
	describe('createCustomerSchema', () => {
		it('aplica status true por padrão e normaliza nome e e-mail', () => {
			const result = createCustomerSchema.safeParse({
				name: '  João Pereira  ',
				email: '  Joao@Cliente.COM  ',
			})

			expect(result.success).toBe(true)

			if (result.success) {
				expect(result.data).toEqual({
					name: 'João Pereira',
					email: 'joao@cliente.com',
					status: true,
				})
			}
		})

		it('preserva status false quando informado explicitamente', () => {
			const result = createCustomerSchema.safeParse({
				name: 'Ana Costa',
				email: 'ana@cliente.com',
				status: false,
			})

			expect(result.success).toBe(true)

			if (result.success) {
				expect(result.data.status).toBe(false)
			}
		})

		it('retorna erros em pt-BR para nome vazio e e-mail inválido', () => {
			const result = createCustomerSchema.safeParse({
				name: '  ',
				email: 'nao-e-email',
				status: true,
			})

			expect(result.success).toBe(false)

			if (!result.success) {
				expect(extractZodFieldErrors(result.error)).toEqual({
					name: 'O nome é obrigatório.',
					email: 'Informe um endereço de e-mail válido.',
				})
			}
		})
	})

	describe('updateCustomerEmailSchema', () => {
		it('normaliza e valida novo e-mail', () => {
			const result = updateCustomerEmailSchema.safeParse({
				email: '  Novo.Email@Empresa.COM  ',
			})

			expect(result.success).toBe(true)

			if (result.success) {
				expect(result.data).toEqual({
					email: 'novo.email@empresa.com',
				})
			}
		})

		it('rejeita e-mail vazio com mensagem em pt-BR', () => {
			const result = updateCustomerEmailSchema.safeParse({
				email: '',
			})

			expect(result.success).toBe(false)

			if (!result.success) {
				expect(extractZodFieldErrors(result.error)).toEqual({
					email: 'O e-mail é obrigatório.',
				})
			}
		})
	})
})
