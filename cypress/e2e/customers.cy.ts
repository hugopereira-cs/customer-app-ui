import {
	API_ENDPOINTS,
	cloneInitialCustomers,
	formatExpectedPtBrDate,
	interceptAuthenticatedSession,
	MOCK_ACCESS_TOKEN,
	MOCK_ADMIN_USER,
	MOCK_STANDARD_USER,
	type MockCustomer,
	replyJson,
} from '../support/api-mocks'
import {
	assertSonnerToast,
	getFieldByLabel,
	getStatCard,
} from '../support/ui-helpers'

describe('Dashboard de clientes, CRUD completo e RBAC', () => {
	it('exibe listagem, KPIs e filtra clientes por nome, e-mail e status', () => {
		interceptAuthenticatedSession({ user: MOCK_ADMIN_USER })

		cy.visit('/')
		cy.wait('@refreshSession')
		cy.wait('@listCustomers')

		getStatCard('Total de clientes').should('contain.text', '3')
		getStatCard('Clientes ativos').should('contain.text', '2')
		getStatCard('Clientes inativos').should('contain.text', '1')

		cy.get('tbody tr').should('have.length', 3)

		cy.get('input[aria-label="Buscar clientes por nome ou e-mail"]').type(
			'Diego',
		)
		cy.get('tbody tr').should('have.length', 1)
		cy.contains('tbody tr', 'Diego Ferreira').should('be.visible')

		cy.get('button[aria-label="Limpar busca"]').click()
		cy.get('input[aria-label="Buscar clientes por nome ou e-mail"]').type(
			'initech.com',
		)
		cy.get('tbody tr').should('have.length', 1)
		cy.contains('tbody tr', 'Fernanda Costa').should('be.visible')

		cy.contains('button', 'Limpar filtros').click()
		cy.get('tbody tr').should('have.length', 3)

		cy.get('fieldset[aria-label="Filtrar por status"]')
			.contains('button', 'Ativos')
			.click()
		cy.get('tbody tr').should('have.length', 2)
		cy.contains('tbody tr', 'Diego Ferreira').should('not.exist')

		cy.get('fieldset[aria-label="Filtrar por status"]')
			.contains('button', 'Inativos')
			.click()
		cy.get('tbody tr').should('have.length', 1)
		cy.contains('tbody tr', 'Diego Ferreira').should('be.visible')

		cy.get('fieldset[aria-label="Filtrar por status"]')
			.contains('button', 'Todos')
			.click()
		cy.get('tbody tr').should('have.length', 3)
	})

	it('executa criação (200 + Customer), edição de e-mail (200 + string) e visualização do drawer de detalhes em pt-BR', () => {
		let customersState: MockCustomer[] = cloneInitialCustomers()
		let hasUpdatedEmail = false

		const createdCustomer: MockCustomer = {
			id: '65f1a2b3c4d5e6f708192b04',
			name: 'Gabriela Martins',
			email: 'gabriela.martins@empresa.com',
			status: false,
			created_at: '2026-03-18T14:20:00.000Z',
			updated_at: '2026-03-18T14:20:00.000Z',
		}

		cy.intercept('POST', API_ENDPOINTS.REFRESH, (req) => {
			replyJson(req, 200, {
				accessToken: MOCK_ACCESS_TOKEN,
				user: MOCK_ADMIN_USER,
			})
		}).as('refreshSession')

		cy.intercept('GET', API_ENDPOINTS.CUSTOMERS, (req) => {
			if (hasUpdatedEmail) {
				req.alias = 'listCustomersAfterEmailUpdate'
			}
			replyJson(req, 200, customersState)
		}).as('listCustomers')

		cy.intercept('POST', API_ENDPOINTS.CUSTOMERS, (req) => {
			expect(req.body).to.deep.equal({
				name: 'Gabriela Martins',
				email: 'gabriela.martins@empresa.com',
				status: false,
			})

			customersState = [createdCustomer, ...customersState]
			replyJson(req, 200, createdCustomer)
		}).as('createCustomer')

		cy.intercept('PATCH', API_ENDPOINTS.CUSTOMER_BY_ID, (req) => {
			const customerId = req.url.split('/').pop()
			expect(customerId).to.eq(createdCustomer.id)
			expect(req.body).to.deep.equal({
				email: 'gabriela.nova@empresa.com',
			})

			hasUpdatedEmail = true
			customersState = customersState.map((item) =>
				item.id === customerId
					? {
							...item,
							email: 'gabriela.nova@empresa.com',
							updated_at: '2026-03-19T16:40:00.000Z',
						}
					: item,
			)

			replyJson(req, 200, 'Customer updated successfully')
		}).as('updateCustomerEmail')

		cy.intercept('GET', API_ENDPOINTS.CUSTOMER_BY_ID, (req) => {
			const customerId = req.url.split('/').pop()
			const found = customersState.find((item) => item.id === customerId)
			expect(found).to.not.equal(undefined)
			replyJson(req, 200, found)
		}).as('getCustomerById')

		cy.visit('/')
		cy.wait('@refreshSession')
		cy.wait('@listCustomers')

		// 1. Criar novo cliente com status inativo
		cy.contains('button', 'Novo cliente').click()
		cy.get('[role="dialog"]').should('be.visible')

		getFieldByLabel('Nome completo', '[role="dialog"]').type('Gabriela Martins')
		getFieldByLabel('E-mail', '[role="dialog"]').type(
			'GABRIELA.MARTINS@EMPRESA.COM',
		)
		cy.get('[role="dialog"] button[role="switch"]')
			.should('have.attr', 'aria-checked', 'true')
			.click()
			.should('have.attr', 'aria-checked', 'false')

		cy.contains('[role="dialog"] button', 'Cadastrar cliente').click()

		cy.wait('@createCustomer').its('response.statusCode').should('eq', 200)
		assertSonnerToast('Cliente cadastrado com sucesso!', 'success')
		cy.get('[role="dialog"]').should('not.exist')

		getStatCard('Total de clientes').should('contain.text', '4')
		getStatCard('Clientes inativos').should('contain.text', '2')
		cy.contains('tbody tr', 'Gabriela Martins')
			.should('contain.text', 'gabriela.martins@empresa.com')
			.and('contain.text', 'Inativo')

		// 2. Editar e-mail do cliente criado
		cy.contains('tbody tr', 'Gabriela Martins')
			.find('button[aria-label="Editar e-mail de Gabriela Martins"]')
			.click()

		cy.get('[role="dialog"]').should('contain.text', 'Editar e-mail do cliente')
		getFieldByLabel('Novo e-mail', '[role="dialog"]')
			.should('have.value', 'gabriela.martins@empresa.com')
			.clear()
			.type('gabriela.nova@empresa.com')

		cy.contains('[role="dialog"] button', 'Salvar e-mail').click()

		cy.wait('@updateCustomerEmail').its('response.statusCode').should('eq', 200)
		cy.wait('@listCustomersAfterEmailUpdate')
			.its('response.statusCode')
			.should('eq', 200)
		assertSonnerToast('E-mail do cliente atualizado com sucesso!', 'success')
		cy.contains('tbody tr', 'Gabriela Martins').should(
			'contain.text',
			'gabriela.nova@empresa.com',
		)

		// 3. Abrir drawer de detalhes (GET /customers/:id) com datas formatadas em pt-BR
		cy.contains('tbody tr', 'Gabriela Martins')
			.find('button[aria-label="Ver detalhes de Gabriela Martins"]')
			.click()

		cy.wait('@getCustomerById').its('response.statusCode').should('eq', 200)

		const expectedCreatedAt = formatExpectedPtBrDate('2026-03-18T14:20:00.000Z')
		const expectedUpdatedAt = formatExpectedPtBrDate('2026-03-19T16:40:00.000Z')

		cy.get('[role="dialog"]').within(() => {
			cy.contains('h2', 'Detalhes do cliente').should('be.visible')
			cy.contains(createdCustomer.id).should('be.visible')
			cy.contains('Gabriela Martins').should('be.visible')
			cy.contains('gabriela.nova@empresa.com').should('be.visible')
			cy.contains('Inativo').should('be.visible')
			cy.contains(expectedCreatedAt).should('be.visible')
			cy.contains(expectedUpdatedAt).should('be.visible')
		})
	})

	it('RBAC (ADMIN): exibe botão Excluir, abre modal de confirmação e remove cliente via DELETE 200 + string', () => {
		let customersState: MockCustomer[] = cloneInitialCustomers()
		const targetCustomer = customersState[1]

		cy.intercept('POST', API_ENDPOINTS.REFRESH, (req) => {
			replyJson(req, 200, {
				accessToken: MOCK_ACCESS_TOKEN,
				user: MOCK_ADMIN_USER,
			})
		}).as('refreshSession')

		cy.intercept('GET', API_ENDPOINTS.CUSTOMERS, (req) => {
			replyJson(req, 200, customersState)
		}).as('listCustomers')

		cy.intercept('DELETE', API_ENDPOINTS.CUSTOMER_BY_ID, (req) => {
			const deletedId = req.url.split('/').pop()
			expect(deletedId).to.eq(targetCustomer.id)
			customersState = customersState.filter((item) => item.id !== deletedId)
			replyJson(req, 200, 'Customer deleted successfully')
		}).as('deleteCustomer')

		cy.visit('/')
		cy.wait('@refreshSession')
		cy.wait('@listCustomers')

		cy.contains('header', 'ADMIN').should('be.visible')

		cy.contains('tbody tr', targetCustomer.name)
			.find(`button[aria-label="Excluir cliente ${targetCustomer.name}"]`)
			.should('be.visible')
			.click()

		cy.get('[role="dialog"]').within(() => {
			cy.contains('h2', 'Excluir cliente').should('be.visible')
			cy.contains(targetCustomer.name).should('be.visible')
			cy.contains(targetCustomer.email).should('be.visible')
			cy.contains('button', 'Confirmar exclusão').click()
		})

		cy.wait('@deleteCustomer').its('response.statusCode').should('eq', 200)
		assertSonnerToast('Cliente excluído com sucesso!', 'success')

		cy.get('[role="dialog"]').should('not.exist')
		cy.contains('tbody tr', targetCustomer.name).should('not.exist')
		getStatCard('Total de clientes').should('contain.text', '2')
		getStatCard('Clientes inativos').should('contain.text', '0')
	})

	it('RBAC (USER): oculta o botão Excluir na tabela e no drawer de detalhes', () => {
		const customers = cloneInitialCustomers()
		const firstCustomer = customers[0]

		interceptAuthenticatedSession({
			user: MOCK_STANDARD_USER,
			customers,
		})

		cy.intercept('GET', API_ENDPOINTS.CUSTOMER_BY_ID, (req) => {
			replyJson(req, 200, firstCustomer)
		}).as('getCustomerById')

		cy.visit('/')
		cy.wait('@refreshSession')
		cy.wait('@listCustomers')

		cy.contains('header', 'USER').should('be.visible')
		cy.contains('button', 'Novo cliente').should('be.visible')
		cy.get('button[aria-label^="Excluir cliente"]').should('not.exist')
		cy.contains('tbody button', 'Excluir').should('not.exist')

		cy.contains('tbody tr', firstCustomer.name)
			.find(`button[aria-label="Ver detalhes de ${firstCustomer.name}"]`)
			.click()

		cy.wait('@getCustomerById')

		cy.get('[role="dialog"]').within(() => {
			cy.contains('h2', 'Detalhes do cliente').should('be.visible')
			cy.contains('button', 'Editar e-mail').should('be.visible')
			cy.contains('button', 'Excluir cliente').should('not.exist')
		})
	})
})
