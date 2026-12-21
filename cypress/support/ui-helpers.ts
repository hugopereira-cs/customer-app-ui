export type ToastType = 'success' | 'error' | 'info' | 'warning'

export function getFieldByLabel(
	labelText: string,
	scopeSelector?: string,
): Cypress.Chainable<JQuery<HTMLInputElement>> {
	const base = scopeSelector ? cy.get(scopeSelector) : cy.root()

	return base
		.contains('label', labelText)
		.invoke('attr', 'for')
		.should('be.a', 'string')
		.then((inputId) => {
			return cy.get<HTMLInputElement>(`[id="${inputId}"]`)
		})
}

export function assertSonnerToast(message: string, type?: ToastType): void {
	const selector = type
		? `[data-sonner-toast][data-type="${type}"]`
		: '[data-sonner-toast]'

	cy.contains(selector, message).should('be.visible')
}

export function getStatCard(
	label: string,
): Cypress.Chainable<JQuery<HTMLElement>> {
	return cy
		.get('section[aria-label="Resumo de clientes"]')
		.contains('article', label)
}
