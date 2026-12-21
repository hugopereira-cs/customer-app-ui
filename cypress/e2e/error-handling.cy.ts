import {
	API_ENDPOINTS,
	cloneInitialCustomers,
	interceptUnauthenticatedBoot,
	MOCK_ACCESS_TOKEN,
	MOCK_ADMIN_USER,
	replyJson,
} from '../support/api-mocks'
import { assertSonnerToast, getFieldByLabel } from '../support/ui-helpers'

describe('Tratamento de erros HTTP (400, 401, 409, 429)', () => {
	it('400: exibe erros por campo retornados em array no formulário', () => {
		interceptUnauthenticatedBoot()

		cy.intercept('POST', API_ENDPOINTS.REGISTER, (req) => {
			replyJson(req, 400, {
				message: 'Validation failed',
				errors: [
					{ field: 'name', message: 'Name is required' },
					{ field: 'email', message: 'Invalid email address' },
				],
			})
		}).as('registerValidationError')

		cy.visit('/register')
		cy.wait('@refreshBoot')

		getFieldByLabel('Nome completo').type('Usuário Teste')
		getFieldByLabel('E-mail').type('usuario@empresa.com')
		getFieldByLabel('Senha').type('Password123')
		cy.contains('button[type="submit"]', 'Criar conta').click()

		cy.wait('@registerValidationError')
			.its('response.statusCode')
			.should('eq', 400)

		getFieldByLabel('Nome completo').should('have.attr', 'aria-invalid', 'true')
		getFieldByLabel('E-mail').should('have.attr', 'aria-invalid', 'true')

		cy.contains('[role="alert"]', 'O nome é obrigatório.').should('be.visible')
		cy.contains(
			'[role="alert"]',
			'Informe um endereço de e-mail válido.',
		).should('be.visible')
		assertSonnerToast(
			'Verifique os campos destacados e tente novamente.',
			'error',
		)
	})

	it('401 no login: exibe erro amigável para Invalid credentials sem sair de /login', () => {
		interceptUnauthenticatedBoot()

		cy.intercept('POST', API_ENDPOINTS.LOGIN, (req) => {
			replyJson(req, 401, { message: 'Invalid credentials' })
		}).as('loginInvalid')

		cy.visit('/login')
		cy.wait('@refreshBoot')

		getFieldByLabel('E-mail').type('ana.admin@empresa.com')
		getFieldByLabel('Senha').type('senha-incorreta')
		cy.contains('button[type="submit"]', 'Entrar').click()

		cy.wait('@loginInvalid').its('response.statusCode').should('eq', 401)

		cy.location('pathname').should('eq', '/login')
		cy.contains('[role="alert"]', 'E-mail ou senha inválidos.').should(
			'be.visible',
		)
		assertSonnerToast('E-mail ou senha inválidos.', 'error')
	})

	it('401 em sessão expirada: redireciona para /login e exibe toast informativo quando o refresh falha', () => {
		const customers = cloneInitialCustomers()
		let shouldExpireSession = false

		cy.intercept('POST', API_ENDPOINTS.REFRESH, (req) => {
			if (!shouldExpireSession) {
				replyJson(req, 200, {
					accessToken: MOCK_ACCESS_TOKEN,
					user: MOCK_ADMIN_USER,
				})
				return
			}

			req.alias = 'refreshFailed'
			replyJson(req, 401, { message: 'Token is invalid' })
		}).as('refreshSession')

		cy.intercept('GET', API_ENDPOINTS.CUSTOMERS, (req) => {
			if (!shouldExpireSession) {
				replyJson(req, 200, customers)
				return
			}

			req.alias = 'expiredListCustomers'
			replyJson(req, 401, { message: 'Token is expired' })
		}).as('listCustomers')

		cy.visit('/')
		cy.wait('@refreshSession')
		cy.wait('@listCustomers')
		cy.contains('tbody tr', 'Carla Mendes').should('be.visible')

		cy.then(() => {
			shouldExpireSession = true
		})

		cy.contains('button', 'Atualizar lista').click()

		cy.wait('@expiredListCustomers')
			.its('response.statusCode')
			.should('eq', 401)
		cy.wait('@refreshFailed').its('response.statusCode').should('eq', 401)

		cy.location('pathname').should('eq', '/login')
		assertSonnerToast('Sua sessão expirou. Faça login novamente.', 'info')
	})

	it('409 no cadastro: destaca campo de e-mail e exibe toast de conflito', () => {
		interceptUnauthenticatedBoot()

		cy.intercept('POST', API_ENDPOINTS.REGISTER, (req) => {
			replyJson(req, 409, { message: 'Email already exists' })
		}).as('registerConflict')

		cy.visit('/register')
		cy.wait('@refreshBoot')

		getFieldByLabel('Nome completo').type('Ana Repetida')
		getFieldByLabel('E-mail').type('ana.admin@empresa.com')
		getFieldByLabel('Senha').type('Password123')
		cy.contains('button[type="submit"]', 'Criar conta').click()

		cy.wait('@registerConflict').its('response.statusCode').should('eq', 409)

		getFieldByLabel('E-mail').should('have.attr', 'aria-invalid', 'true')
		cy.contains('[role="alert"]', 'Este e-mail já está cadastrado.').should(
			'be.visible',
		)
		assertSonnerToast('Este e-mail já está cadastrado.', 'error')
	})

	it('429: exibe toast de aviso sobre limite de tentativas', () => {
		interceptUnauthenticatedBoot()

		cy.intercept('POST', API_ENDPOINTS.LOGIN, (req) => {
			replyJson(req, 429, {
				message: 'Too many requests, please try again later',
			})
		}).as('loginRateLimited')

		cy.visit('/login')
		cy.wait('@refreshBoot')

		getFieldByLabel('E-mail').type('ana.admin@empresa.com')
		getFieldByLabel('Senha').type('Password123')
		cy.contains('button[type="submit"]', 'Entrar').click()

		cy.wait('@loginRateLimited').its('response.statusCode').should('eq', 429)

		cy.contains(
			'[role="alert"]',
			'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.',
		).should('be.visible')
		assertSonnerToast(
			'Muitas tentativas em sequência. Aguarde alguns instantes e tente novamente.',
			'warning',
		)
	})
})
