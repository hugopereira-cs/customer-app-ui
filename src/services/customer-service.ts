import { CUSTOMER_ROUTES } from '../constants/api'
import type {
	CreateCustomerInput,
	Customer,
	UpdateCustomerEmailInput,
} from '../types/customer'
import { apiClient } from './api-client'

export const customerService = {
	async list(): Promise<Customer[]> {
		const { data } = await apiClient.get<Customer[]>(CUSTOMER_ROUTES.BASE)
		return data
	},

	async getById(id: string): Promise<Customer> {
		const { data } = await apiClient.get<Customer>(CUSTOMER_ROUTES.BY_ID(id))
		return data
	},

	async create(input: CreateCustomerInput): Promise<Customer> {
		const { data } = await apiClient.post<Customer>(CUSTOMER_ROUTES.BASE, input)
		return data
	},

	async updateEmail(
		id: string,
		input: UpdateCustomerEmailInput,
	): Promise<string> {
		const { data } = await apiClient.patch<string>(
			CUSTOMER_ROUTES.BY_ID(id),
			input,
		)
		return data
	},

	async remove(id: string): Promise<string> {
		const { data } = await apiClient.delete<string>(CUSTOMER_ROUTES.BY_ID(id))
		return data
	},
}
