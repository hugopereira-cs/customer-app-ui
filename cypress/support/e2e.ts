import { API_ENDPOINTS, buildCorsHeaders } from './api-mocks'

beforeEach(() => {
	cy.intercept('OPTIONS', API_ENDPOINTS.ANY, (req) => {
		req.reply({
			statusCode: 204,
			headers: buildCorsHeaders(req),
		})
	})
})
