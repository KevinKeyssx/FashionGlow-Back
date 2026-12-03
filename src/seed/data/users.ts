import type { SeedUser } from './types';

export const MOCK_USERS: SeedUser[] = [
	{
		id			: '01FGUSER000000000000000001',
		email		: 'keyss1700@gmail.com',
		name		: 'Kevin Candia',
		avatarUrl	: null,
		role		: 'SUPER_ADMIN',
		isActive	: true,
	},
	{
		id			: '01FGUSER000000000000000002',
		email		: 'admin@fashionglow.cl',
		name		: 'Camila Rojas',
		avatarUrl	: null,
		role		: 'ADMIN',
		isActive	: true,
	},
	{
		id			: '01FGUSER000000000000000003',
		email		: 'sofia.mendoza@fashionglow.cl',
		name		: 'Sofía Mendoza',
		avatarUrl	: null,
		role		: 'CUSTOMER',
		isActive	: true,
	},
	{
		id			: '01FGUSER000000000000000004',
		email		: 'diego.torres@fashionglow.cl',
		name		: 'Diego Torres',
		avatarUrl	: null,
		role		: 'CUSTOMER',
		isActive	: false,
	},
];
