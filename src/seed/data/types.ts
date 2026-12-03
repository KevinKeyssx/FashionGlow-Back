export type Gender = 'HOMBRE' | 'MUJER' | 'UNISEX';

export interface Category {
	id			: string;
	name		: string;
	slug		: string;
	isActive	: boolean;
}

export interface Subcategory {
	id			: string;
	categoryId	: string;
	name		: string;
	slug		: string;
	sortOrder	: number | null;
	isActive	: boolean;
}

export interface Brand {
	id			: string;
	name		: string;
	slug		: string;
}

export interface Product {
	id					: string;
	subcategoryId		: string;
	brandId				: string;
	name				: string;
	slug				: string;
	description			: string;
	gender				: Gender;
	basePrice			: number;
	discountPrice		: number | null;
	minEffectivePrice	: number;
	searchKeywords		: string[];
	isFeatured			: boolean;
	isActive			: boolean;
	createdAt			: string;
}

export type ColorFamily =
	| 'BLACK'
	| 'WHITE'
	| 'GRAY'
	| 'BEIGE'
	| 'BROWN'
	| 'BLUE'
	| 'GREEN'
	| 'RED'
	| 'PINK'
	| 'PURPLE'
	| 'YELLOW'
	| 'ORANGE'
	| 'GOLD'
	| 'SILVER'
	| 'MULTICOLOR'
	| 'TRANSPARENT';

export interface Color {
	id			: string;
	name		: string;
	colorFamily	: ColorFamily;
	hex			: string;
	isActive	: boolean;
}

export interface Size {
	id			: string;
	name		: string;
	sortOrder	: number;
	isActive	: boolean;
}

export interface SubcategorySize {
	subcategoryId	: string;
	sizeId			: string;
}

export interface ProductVariant {
	id				: string;
	productId		: string;
	sku				: string;
	sizeId			: string;
	colorId			: string;
	stock			: number;
	price			: number | null;
	discountPrice	: number | null;
}

export interface ProductImage {
	id			: string;
	productId	: string | null;
	url			: string;
	altText		: string | null;
}

export interface VariantImage {
	variantId	: string;
	imageId		: string;
	position	: number;
	isPrimary	: boolean;
}

export interface AttributeDefinition {
	id				: string;
	name			: string;
	slug			: string;
	isFilterable	: boolean;
}

export interface AttributeOption {
	id				: string;
	attributeId		: string;
	displayValue	: string;
	filterSlug		: string;
}

export interface ProductAttribute {
	productId			: string;
	attributeOptionId	: string;
}

export type UserRole = 'SUPER_ADMIN' | 'ADMIN' | 'CUSTOMER';

export interface SeedUser {
	id			: string;
	email		: string;
	name		: string;
	avatarUrl	: string | null;
	role		: UserRole;
	isActive	: boolean;
}
