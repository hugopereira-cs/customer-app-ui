export const USER_ROLES = {
	USER: 'USER',
	ADMIN: 'ADMIN',
} as const

export const USER_ROLE_LABELS = {
	[USER_ROLES.USER]: 'Usuário',
	[USER_ROLES.ADMIN]: 'Administrador',
} as const
