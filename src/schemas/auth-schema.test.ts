import { describe, expect, it } from 'vitest'
import {
	extractZodFieldErrors,
	loginSchema,
	MIN_PASSWORD_LENGTH,
	registerSchema,
} from './auth-schema'

describe('auth-schema', () => {
	describe('loginSchema', () => {
		it('normaliza e valida credenciais válidas aceitando senha com 1 caractere', () => {
			const result = loginSchema.safeParse({
				email: '  Admin@Example.COM  ',
				password: 'x',
			})

			expect(result.success).toBe(true)

			if (result.success) {
				expect(result.data).toEqual({
					email: 'admin@example.com',
					password: 'x',
				})
			}
		})

		it('retorna erros em pt-BR quando e-mail e senha estão vazios', () => {
			const result = loginSchema.safeParse({
				email: '   ',
				password: '',
			})

			expect(result.success).toBe(false)

			if (!result.success) {
				expect(extractZodFieldErrors(result.error)).toEqual({
					email: 'O e-mail é obrigatório.',
					password: 'A senha é obrigatória.',
				})
			}
		})

		it('rejeita endereço de e-mail inválido', () => {
			const result = loginSchema.safeParse({
				email: 'email-invalido',
				password: 'secret',
			})

			expect(result.success).toBe(false)

			if (!result.success) {
				expect(extractZodFieldErrors(result.error)).toEqual({
					email: 'Informe um endereço de e-mail válido.',
				})
			}
		})
	})

	describe('registerSchema', () => {
		it('normaliza nome e e-mail e valida senha com tamanho mínimo', () => {
			const result = registerSchema.safeParse({
				name: '  Maria Silva  ',
				email: '  Maria@Empresa.COM ',
				password: 'a'.repeat(MIN_PASSWORD_LENGTH),
			})

			expect(result.success).toBe(true)

			if (result.success) {
				expect(result.data).toEqual({
					name: 'Maria Silva',
					email: 'maria@empresa.com',
					password: 'a'.repeat(MIN_PASSWORD_LENGTH),
				})
			}
		})

		it('rejeita nome vazio e senha menor que o mínimo exigido pela API', () => {
			const result = registerSchema.safeParse({
				name: '   ',
				email: 'maria@empresa.com',
				password: '12345',
			})

			expect(result.success).toBe(false)

			if (!result.success) {
				expect(extractZodFieldErrors(result.error)).toEqual({
					name: 'O nome é obrigatório.',
					password: `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
				})
			}
		})

		it('exibe mensagem de senha obrigatória quando a senha está vazia', () => {
			const result = registerSchema.safeParse({
				name: 'Maria Silva',
				email: 'maria@empresa.com',
				password: '',
			})

			expect(result.success).toBe(false)

			if (!result.success) {
				expect(extractZodFieldErrors(result.error)).toEqual({
					password: 'A senha é obrigatória.',
				})
			}
		})
	})
})
