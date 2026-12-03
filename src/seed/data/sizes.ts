import type { Size, SubcategorySize } from './types';

export const MOCK_SIZES: Size[] = [
	// Ropa
	{
		id			: '30000000-0000-4000-8000-000000000001',
		name		: 'XS',
		sortOrder	: 10,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000002',
		name		: 'S',
		sortOrder	: 20,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000003',
		name		: 'M',
		sortOrder	: 30,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000004',
		name		: 'L',
		sortOrder	: 40,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000005',
		name		: 'XL',
		sortOrder	: 50,
		isActive	: true,
	},
	// Calzado
	{
		id			: '30000000-0000-4000-8000-000000000006',
		name		: '36',
		sortOrder	: 136,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000007',
		name		: '37',
		sortOrder	: 137,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000008',
		name		: '38',
		sortOrder	: 138,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000009',
		name		: '39',
		sortOrder	: 139,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000010',
		name		: '40',
		sortOrder	: 140,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000011',
		name		: '41',
		sortOrder	: 141,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000012',
		name		: '42',
		sortOrder	: 142,
		isActive	: true,
	},
	// Cinturones
	{
		id			: '30000000-0000-4000-8000-000000000013',
		name		: '85cm',
		sortOrder	: 285,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000014',
		name		: '90cm',
		sortOrder	: 290,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000015',
		name		: '95cm',
		sortOrder	: 295,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000016',
		name		: '100cm',
		sortOrder	: 300,
		isActive	: true,
	},
	// Única / Estándar
	{
		id			: '30000000-0000-4000-8000-000000000017',
		name		: 'Único',
		sortOrder	: 901,
		isActive	: true,
	},
	{
		id			: '30000000-0000-4000-8000-000000000018',
		name		: 'Estándar',
		sortOrder	: 902,
		isActive	: true,
	},
];

const CLOTHING_SIZE_IDS: string[] = [
	'30000000-0000-4000-8000-000000000001',
	'30000000-0000-4000-8000-000000000002',
	'30000000-0000-4000-8000-000000000003',
	'30000000-0000-4000-8000-000000000004',
	'30000000-0000-4000-8000-000000000005',
];

const FOOTWEAR_SIZE_IDS: string[] = [
	'30000000-0000-4000-8000-000000000006',
	'30000000-0000-4000-8000-000000000007',
	'30000000-0000-4000-8000-000000000008',
	'30000000-0000-4000-8000-000000000009',
	'30000000-0000-4000-8000-000000000010',
	'30000000-0000-4000-8000-000000000011',
	'30000000-0000-4000-8000-000000000012',
];

const BELT_SIZE_IDS: string[] = [
	'30000000-0000-4000-8000-000000000013',
	'30000000-0000-4000-8000-000000000014',
	'30000000-0000-4000-8000-000000000015',
	'30000000-0000-4000-8000-000000000016',
];

const UNIQUE_SIZE_IDS: string[] = [
	'30000000-0000-4000-8000-000000000017',
	'30000000-0000-4000-8000-000000000018',
];

const SUBCATEGORY_SIZE_MAP: Array<{ subcategoryId: string; sizeIds: string[] }> = [
	// Ropa
	{ subcategoryId: 'SUBCAT010000000000000001', sizeIds: CLOTHING_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000002', sizeIds: CLOTHING_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000003', sizeIds: CLOTHING_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000004', sizeIds: CLOTHING_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000005', sizeIds: CLOTHING_SIZE_IDS },
	// Calzado
	{ subcategoryId: 'SUBCAT010000000000000006', sizeIds: FOOTWEAR_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000007', sizeIds: FOOTWEAR_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000008', sizeIds: FOOTWEAR_SIZE_IDS },
	// Accesorios
	{ subcategoryId: 'SUBCAT010000000000000009', sizeIds: UNIQUE_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000010', sizeIds: UNIQUE_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000011', sizeIds: BELT_SIZE_IDS },
	// Deportivo
	{ subcategoryId: 'SUBCAT010000000000000012', sizeIds: CLOTHING_SIZE_IDS },
	{ subcategoryId: 'SUBCAT010000000000000013', sizeIds: FOOTWEAR_SIZE_IDS },
];

export const MOCK_SUBCATEGORY_SIZES: SubcategorySize[] = SUBCATEGORY_SIZE_MAP.flatMap(
	( entry ): SubcategorySize[] => entry.sizeIds.map( ( sizeId: string ): SubcategorySize => ({
		subcategoryId	: entry.subcategoryId,
		sizeId,
	}) ),
);
