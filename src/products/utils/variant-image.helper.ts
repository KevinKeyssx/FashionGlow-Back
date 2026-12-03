import { randomBytes } from 'crypto';
import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';
import type { ColorFamily } from '@prisma/client';

export interface VariantImageResponse {
	id			: string;
	url			: string;
	altText		: string | null;
	position	: number;
	isPrimary	: boolean;
}

export interface VariantColorSummary {
	id			: string;
	name		: string;
	colorFamily	: ColorFamily;
	hex			: string;
}

export interface VariantSizeSummary {
	id			: string;
	name		: string;
	sortOrder	: number;
}

export interface ProductImagePoolItem {
	id			: string;
	productId	: string | null;
	url			: string;
	altText		: string | null;
	createdAt	: Date;
	updatedAt	: Date;
}

export interface ProductVariantWithImages {
	id				: string;
	productId?		: string;
	sku				: string;
	size			: VariantSizeSummary;
	color			: VariantColorSummary;
	stock			: number;
	price			: number | null;
	discountPrice	: number | null;
	createdAt?		: Date;
	updatedAt?		: Date;
	primaryImage	: VariantImageResponse | null;
	images			: VariantImageResponse[];
}

export interface NormalizableVariantImage {
	position	: number;
	isPrimary	: boolean;
}

export interface HydratedVariantImagesResult {
	primaryImage	: VariantImageResponse | null;
	images			: VariantImageResponse[];
}

export const IMAGE_MULTER_OPTIONS: MulterOptions = {
	limits		: {
		fileSize	: 10 * 1024 * 1024,
	},
	fileFilter	: ( _req, file, callback ): void => {
		if ( !file.mimetype || !file.mimetype.startsWith( 'image/' ) ) {
			callback( new BadRequestException( `Archivo '${ file.originalname }' inválido: solo se permiten imágenes` ), false );
			return;
		}
		callback( null, true );
	},
};

export function normalizeVariantImages<T extends NormalizableVariantImage>( items: T[] ): T[] {
	if ( items.length === 0 ) {
		return [];
	}

	const sorted: T[] = [ ...items ].sort( ( a: T, b: T ): number => a.position - b.position );
	const firstPrimaryIdx: number = sorted.findIndex( ( item: T ): boolean => item.isPrimary );
	const targetIdx: number = firstPrimaryIdx >= 0 ? firstPrimaryIdx : 0;

	return sorted.map( ( item: T, index: number ): T => ({
		...item,
		isPrimary	: index === targetIdx,
	}) );
}

export function hydrateVariantImages( rawVariantImages: any[] ): HydratedVariantImagesResult {
	const mapped: VariantImageResponse[] = ( rawVariantImages || [] )
		.filter( ( vi: any ): boolean => Boolean( vi?.image ) )
		.map( ( vi: any ): VariantImageResponse => ({
			id			: vi.image.id,
			url			: vi.image.url,
			altText		: vi.image.altText ?? null,
			position	: vi.position ?? 0,
			isPrimary	: Boolean( vi.isPrimary ),
		}) )
		.sort( ( a: VariantImageResponse, b: VariantImageResponse ): number => a.position - b.position );

	const primaryImage: VariantImageResponse | null = mapped.find( ( img: VariantImageResponse ): boolean => img.isPrimary )
		|| mapped[ 0 ]
		|| null;

	return {
		primaryImage,
		images	: mapped,
	};
}

export function extractImageFilename( secureUrl: string ): string {
	const cleanUrl: string = secureUrl.split( '?' )[ 0 ];
	return cleanUrl.split( '/' ).pop() || cleanUrl;
}

export function generateProductSlug( name: string ): string {
	const baseSlug: string = name
		.toLowerCase()
		.normalize( 'NFD' )
		.replace( /[\u0300-\u036f]/g, '' )
		.replace( /[^a-z0-9\s-]/g, '' )
		.trim()
		.replace( /\s+/g, '-' )
		.replace( /-+/g, '-' );

	const uniqueSuffix: string = randomBytes( 4 ).toString( 'hex' );
	return baseSlug ? `${ baseSlug }-${ uniqueSuffix }` : `prod-${ uniqueSuffix }`;
}
