import { describe, expect, it } from 'vitest'
import {
	createCustomerSchema,
	extractZodFieldErrors,
	updateCustomerSchema,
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

	describe('updateCustomerSchema', () => {
		it('aceita atualização parcial de apenas status', () => {
			const result = updateCustomerSchema.safeParse({ status: false })

			expect(result.success).toBe(true)

			if (result.success) {
				expect(result.data).toEqual({ status: false })
			}
		})

		it('normaliza e valida nome e e-mail em atualização parcial', () => {
			const result = updateCustomerSchema.safeParse({
				name: '  Maria Clara  ',
				email: '  Novo.Email@Empresa.COM  ',
			})

			expect(result.success).toBe(true)

			if (result.success) {
				expect(result.data).toEqual({
					name: 'Maria Clara',
					email: 'novo.email@empresa.com',
				})
			}
		})

		it('rejeita objeto vazio exigindo ao menos um campo', () => {
			const result = updateCustomerSchema.safeParse({})

			expect(result.success).toBe(false)

			if (!result.success) {
				expect(result.error.issues[0]?.message).toBe(
					'Altere ao menos um campo (nome, e-mail ou status) para salvar.',
				)
			}
		})

		it('rejeita nome vazio e e-mail inválido com mensagens em pt-BR', () => {
			const result = updateCustomerSchema.safeParse({
				name: '   ',
				email: '',
			})

			expect(result.success).toBe(false)

			if (!result.success) {
				expect(extractZodFieldErrors(result.error)).toEqual({
					name: 'O nome é obrigatório.',
					email: 'O e-mail é obrigatório.',
				})
			}
		})
	})
})
