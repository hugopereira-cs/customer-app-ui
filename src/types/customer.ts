export interface Customer {
	id: string
	name: string
	email: string
	status: boolean
	userId?: string | null
	created_at: string | null
	updated_at: string | null
}

export interface CreateCustomerInput {
	name: string
	email: string
	status?: boolean
}

export interface UpdateCustomerInput {
	name?: string
	email?: string
	status?: boolean
}
