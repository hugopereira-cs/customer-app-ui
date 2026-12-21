import {
	API_ENDPOINTS,
	cloneInitialCustomers,
	interceptUnauthenticatedBoot,
	MOCK_ACCESS_TOKEN,
	MOCK_ADMIN_USER,
	MOCK_REFRESHED_ACCESS_TOKEN,
	replyJson,
} from '../support/api-mocks'
import { assertSonnerToast, getFieldByLabel } from '../support/ui-helpers'

describe('Autenticação e gerenciamento de sessão JWT', () => {
	it('realiza cadastro, exibe toast de sucesso e redireciona para /login com e-mail pré-preenchido', () => {
		interceptUnauthenticatedBoot()

		cy.intercept('POST', API_ENDPOINTS.REGISTER, (req) => {
			expect(req.body).to.deep.equal({
				name: 'Mariana Souza',
				email: 'mariana.souza@empresa.com',
				password: 'Password123',
			})

			replyJson(req, 201, {
				id: '65f1a2b3c4d5e6f708192a99',
				name: 'Mariana Souza',
				email: 'mariana.souza@empresa.com',
				role: 'USER',
				created_at: '2026-03-15T14:00:00.000Z',
			})
		}).as('registerUser')

		cy.visit('/register')
		cy.wait('@refreshBoot')

		getFieldByLabel('Nome completo').type('Mariana Souza')
		getFieldByLabel('E-mail').type('MARIANA.SOUZA@EMPRESA.COM')
		getFieldByLabel('Senha').type('Password123')
		cy.contains('button[type="submit"]', 'Criar conta').click()

		cy.wait('@registerUser').its('response.statusCode').should('eq', 201)

		cy.location('pathname').should('eq', '/login')
		assertSonnerToast(
			'Conta criada com sucesso! Faça login para continuar.',
			'success',
		)
		cy.contains(
			'Conta criada! Seu e-mail já foi preenchido — informe sua senha para entrar.',
		).should('be.visible')
		getFieldByLabel('E-mail').should('have.value', 'mariana.souza@empresa.com')
	})

	it('realiza login com sucesso, autentica o dashboard e mantém o accessToken apenas em memória', () => {
		const customers = cloneInitialCustomers()
		interceptUnauthenticatedBoot()

		cy.intercept('POST', API_ENDPOINTS.LOGIN, (req) => {
			expect(req.body).to.deep.equal({
				email: MOCK_ADMIN_USER.email,
				password: 'Password123',
			})

			replyJson(req, 200, {
				accessToken: MOCK_ACCESS_TOKEN,
				user: MOCK_ADMIN_USER,
			})
		}).as('loginUser')

		cy.intercept('GET', API_ENDPOINTS.CUSTOMERS, (req) => {
			expect(req.headers.authorization).to.eq(`Bearer ${MOCK_ACCESS_TOKEN}`)
			replyJson(req, 200, customers)
		}).as('listCustomers')

		cy.visit('/login')
		cy.wait('@refreshBoot')

		getFieldByLabel('E-mail').type(MOCK_ADMIN_USER.email)
		getFieldByLabel('Senha').type('Password123')
		cy.contains('button[type="submit"]', 'Entrar').click()

		cy.wait('@loginUser').its('response.statusCode').should('eq', 200)
		cy.wait('@listCustomers').its('response.statusCode').should('eq', 200)

		cy.location('pathname').should('eq', '/')
		assertSonnerToast('Login realizado com sucesso!', 'success')
		cy.contains('h1', 'Clientes').should('be.visible')
		cy.contains('header', MOCK_ADMIN_USER.name).should('be.visible')
		cy.contains('header', 'ADMIN').should('be.visible')
		cy.contains('tbody tr', 'Carla Mendes').should('be.visible')

		cy.window().then((win) => {
			expect(win.localStorage.length).to.eq(0)
			expect(win.sessionStorage.length).to.eq(0)
		})
	})

	it('restaura a sessão via POST /auth/refresh ao recarregar a página', () => {
		const customers = cloneInitialCustomers()
		let refreshCalls = 0

		cy.intercept('POST', API_ENDPOINTS.REFRESH, (req) => {
			refreshCalls += 1

			if (refreshCalls === 1) {
				replyJson(req, 200, {
					accessToken: MOCK_ACCESS_TOKEN,
					user: MOCK_ADMIN_USER,
				})
				return
			}

			req.alias = 'refreshAfterReload'
			replyJson(req, 200, {
				accessToken: MOCK_REFRESHED_ACCESS_TOKEN,
				user: MOCK_ADMIN_USER,
			})
		}).as('refreshSession')

		cy.intercept('GET', API_ENDPOINTS.CUSTOMERS, (req) => {
			if (refreshCalls >= 2) {
				req.alias = 'listCustomersAfterReload'
				expect(req.headers.authorization).to.eq(
					`Bearer ${MOCK_REFRESHED_ACCESS_TOKEN}`,
				)
			} else {
				expect(req.headers.authorization).to.eq(`Bearer ${MOCK_ACCESS_TOKEN}`)
			}

			replyJson(req, 200, customers)
		}).as('listCustomers')

		cy.visit('/')
		cy.wait('@refreshSession')
		cy.wait('@listCustomers')
		cy.contains('tbody tr', 'Carla Mendes').should('be.visible')

		cy.reload()

		cy.wait('@refreshAfterReload').its('response.statusCode').should('eq', 200)
		cy.wait('@listCustomersAfterReload')
			.its('response.statusCode')
			.should('eq', 200)

		cy.location('pathname').should('eq', '/')
		cy.contains('header', MOCK_ADMIN_USER.name).should('be.visible')
		cy.contains('tbody tr', 'Carla Mendes').should('be.visible')
		cy.then(() => {
			expect(refreshCalls).to.eq(2)
		})
	})

	it('renova o token transparentemente em 401 (Token is expired) e reexecuta a chamada com sucesso', () => {
		const initialCustomers = cloneInitialCustomers()
		const refreshedCustomers = [
			...initialCustomers,
			{
				id: '65f1a2b3c4d5e6f708192b99',
				name: 'Lucas Ribeiro',
				email: 'lucas.ribeiro@empresa.com',
				status: true,
				created_at: '2026-03-16T12:00:00.000Z',
				updated_at: '2026-03-16T12:00:00.000Z',
			},
		]

		let shouldExpireNextList = false
		let expiredOnce = false
		let refreshCallsAfterExpiry = 0

		cy.intercept('POST', API_ENDPOINTS.REFRESH, (req) => {
			if (!shouldExpireNextList) {
				replyJson(req, 200, {
					accessToken: MOCK_ACCESS_TOKEN,
					user: MOCK_ADMIN_USER,
				})
				return
			}

			refreshCallsAfterExpiry += 1
			req.alias = 'refreshAfterExpiry'
			replyJson(req, 200, {
				accessToken: MOCK_REFRESHED_ACCESS_TOKEN,
				user: MOCK_ADMIN_USER,
			})
		}).as('refreshSession')

		cy.intercept('GET', API_ENDPOINTS.CUSTOMERS, (req) => {
			if (!shouldExpireNextList) {
				expect(req.headers.authorization).to.eq(`Bearer ${MOCK_ACCESS_TOKEN}`)
				replyJson(req, 200, initialCustomers)
				return
			}

			if (!expiredOnce) {
				expiredOnce = true
				req.alias = 'expiredListCustomers'
				expect(req.headers.authorization).to.eq(`Bearer ${MOCK_ACCESS_TOKEN}`)
				replyJson(req, 401, { message: 'Token is expired' })
				return
			}

			req.alias = 'retriedListCustomers'
			expect(req.headers.authorization).to.eq(
				`Bearer ${MOCK_REFRESHED_ACCESS_TOKEN}`,
			)
			replyJson(req, 200, refreshedCustomers)
		}).as('listCustomers')

		cy.visit('/')
		cy.wait('@refreshSession')
		cy.wait('@listCustomers')
		cy.contains('tbody tr', 'Carla Mendes').should('be.visible')

		cy.then(() => {
			shouldExpireNextList = true
		})

		cy.contains('button', 'Atualizar lista').click()

		cy.wait('@expiredListCustomers')
			.its('response.statusCode')
			.should('eq', 401)
		cy.wait('@refreshAfterExpiry').its('response.statusCode').should('eq', 200)
		cy.wait('@retriedListCustomers')
			.its('response.statusCode')
			.should('eq', 200)

		cy.location('pathname').should('eq', '/')
		cy.contains('tbody tr', 'Lucas Ribeiro').should('be.visible')
		cy.then(() => {
			expect(refreshCallsAfterExpiry).to.eq(1)
		})
	})

	it('encerra a sessão pelo menu do usuário e redireciona para /login', () => {
		const customers = cloneInitialCustomers()

		cy.intercept('POST', API_ENDPOINTS.REFRESH, (req) => {
			replyJson(req, 200, {
				accessToken: MOCK_ACCESS_TOKEN,
				user: MOCK_ADMIN_USER,
			})
		}).as('refreshSession')

		cy.intercept('GET', API_ENDPOINTS.CUSTOMERS, (req) => {
			replyJson(req, 200, customers)
		}).as('listCustomers')

		cy.intercept('POST', API_ENDPOINTS.LOGOUT, (req) => {
			replyJson(req, 200, { message: 'Logged out successfully' })
		}).as('logoutUser')

		cy.visit('/')
		cy.wait('@refreshSession')
		cy.wait('@listCustomers')

		cy.contains('header button', MOCK_ADMIN_USER.name).click()
		cy.get('[role="menu"][aria-label="Menu do usuário"]').should('be.visible')
		cy.contains('[role="menuitem"]', 'Sair da conta').click()

		cy.wait('@logoutUser').its('response.statusCode').should('eq', 200)
		cy.location('pathname').should('eq', '/login')
		assertSonnerToast('Você saiu da sua conta.', 'success')
	})
})
