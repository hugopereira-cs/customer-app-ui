export interface ApiFieldError {
	field: string
	message: string
}

export interface ApiErrorResponse {
	message: string
	errors?: ApiFieldError[]
}

export type FieldErrors = Record<string, string>

export interface ParsedApiError {
	status: number | null
	message: string
	rawMessage: string | null
	fieldErrors: FieldErrors
	isInvalidCredentials: boolean
	isSessionExpired: boolean
	isForbidden: boolean
	isConflict: boolean
	isRateLimited: boolean
	isNetworkError: boolean
}
