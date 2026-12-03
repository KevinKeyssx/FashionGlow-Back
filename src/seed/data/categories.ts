import type { Category, Subcategory } from './types';

export const MOCK_CATEGORIES: Category[] = [
	{
		id			: 'CAT0100000000000000000001',
		name		: 'Ropa',
		slug		: 'ropa',
		isActive	: true,
	},
	{
		id			: 'CAT0100000000000000000002',
		name		: 'Calzado',
		slug		: 'calzado',
		isActive	: true,
	},
	{
		id			: 'CAT0100000000000000000003',
		name		: 'Accesorios',
		slug		: 'accesorios',
		isActive	: true,
	},
	{
		id			: 'CAT0100000000000000000004',
		name		: 'Deportivo',
		slug		: 'deportivo',
		isActive	: true,
	},
];

export const MOCK_SUBCATEGORIES: Subcategory[] = [
	// Ropa
	{
		id			: 'SUBCAT010000000000000001',
		categoryId	: 'CAT0100000000000000000001',
		name		: 'Poleras',
		slug		: 'poleras',
		sortOrder	: 1,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000002',
		categoryId	: 'CAT0100000000000000000001',
		name		: 'Pantalones',
		slug		: 'pantalones',
		sortOrder	: 2,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000003',
		categoryId	: 'CAT0100000000000000000001',
		name		: 'Jeans',
		slug		: 'jeans',
		sortOrder	: 3,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000004',
		categoryId	: 'CAT0100000000000000000001',
		name		: 'Vestidos',
		slug		: 'vestidos',
		sortOrder	: null,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000005',
		categoryId	: 'CAT0100000000000000000001',
		name		: 'Chaquetas',
		slug		: 'chaquetas',
		sortOrder	: 5,
		isActive	: true,
	},
	// Calzado
	{
		id			: 'SUBCAT010000000000000006',
		categoryId	: 'CAT0100000000000000000002',
		name		: 'Zapatillas',
		slug		: 'zapatillas',
		sortOrder	: 4,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000007',
		categoryId	: 'CAT0100000000000000000002',
		name		: 'Chalas y Sandalias',
		slug		: 'chalas-y-sandalias',
		sortOrder	: null,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000008',
		categoryId	: 'CAT0100000000000000000002',
		name		: 'Botas',
		slug		: 'botas',
		sortOrder	: null,
		isActive	: true,
	},
	// Accesorios
	{
		id			: 'SUBCAT010000000000000009',
		categoryId	: 'CAT0100000000000000000003',
		name		: 'Gorros y Gorras',
		slug		: 'gorros-y-gorras',
		sortOrder	: null,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000010',
		categoryId	: 'CAT0100000000000000000003',
		name		: 'Bolsos y Mochilas',
		slug		: 'bolsos-y-mochilas',
		sortOrder	: null,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000011',
		categoryId	: 'CAT0100000000000000000003',
		name		: 'Cinturones',
		slug		: 'cinturones',
		sortOrder	: null,
		isActive	: true,
	},
	// Deportivo
	{
		id			: 'SUBCAT010000000000000012',
		categoryId	: 'CAT0100000000000000000004',
		name		: 'Ropa Deportiva',
		slug		: 'ropa-deportiva',
		sortOrder	: null,
		isActive	: true,
	},
	{
		id			: 'SUBCAT010000000000000013',
		categoryId	: 'CAT0100000000000000000004',
		name		: 'Calzado Deportivo',
		slug		: 'calzado-deportivo',
		sortOrder	: null,
		isActive	: true,
	},
];
