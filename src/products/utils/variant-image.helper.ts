import { BadRequestException } from '@nestjs/common';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';

export interface VariantImageResponse {
	id			: string;
	url			: string;
	altText		: string | null;
	position	: number;
	isPrimary	: boolean;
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
	size			: string;
	sizeOrder		: number;
	colorName		: string;
	colorFamily		: string;
	colorHex		: string;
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

export async function uploadImageToStorageHook( file: Express.Multer.File, productId: string ): Promise<string> {
	// TODO: Integrar llamada al microservicio externo de storage enviando el buffer del archivo
	const sanitizedName: string = file.originalname.replace( /[^a-zA-Z0-9._-]/g, '_' );
	const uniqueSuffix: string = `${ Date.now() }-${ Math.random().toString( 36 ).slice( 2, 8 ) }`;
	return `https://pending-storage.fashionglow.local/products/${ productId }/${ uniqueSuffix }-${ sanitizedName }`;
}

export async function deleteImageFromStorageHook( _url: string ): Promise<void> {
	// TODO: Integrar llamada al microservicio externo de storage para eliminar el archivo físico
}
