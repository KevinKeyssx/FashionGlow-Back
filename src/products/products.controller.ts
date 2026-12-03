import type { Response } from 'express';

import {
	Controller,
	Get,
	Post,
	Patch,
	Delete,
	Param,
	Query,
	Body,
	Res,
	UploadedFiles,
	UseInterceptors,
	UseGuards,
	BadRequestException,
	ValidationPipe,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiSecurity, ApiHeader, ApiOperation, ApiConsumes, ApiBody, ApiQuery } from '@nestjs/swagger';

import { Product } from '@prisma/client';

import { ENVS }                 from '../config/envs';
import { XSecretGuard }         from '../auth/guards/x-secret.guard';
import {
	ProductsService,
	ProductWithRelations,
	PaginatedProductsResponse,
	RemoveProductImageResult,
	DeleteAllVariantsResult,
}                               from './products.service';
import {
	ProductImagePoolItem,
	IMAGE_MULTER_OPTIONS,
}                               from './utils/variant-image.helper';
import { FilterProductsDto }    from './dto/filter-products.dto';
import { CreateProductDto }     from './dto/create-product.dto';
import { UpdateProductDto }     from './dto/update-product.dto';


@ApiTags( 'Products' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name		: 'x-secret',
	description	: 'Clave secreta x-secret requerida para autorización',
	required	: true,
})
@UseGuards( XSecretGuard )
@Controller( 'products' )
export class ProductsController {

	constructor(
		private readonly productsService: ProductsService
	) {}


	async #parseAndValidateCreatePayload( rawData: unknown ): Promise<CreateProductDto> {
		if ( !rawData ) {
			throw new BadRequestException( 'El campo "data" con el JSON del producto es obligatorio' );
		}

		let parsedPayload: unknown = rawData;

		if ( typeof rawData === 'string' ) {
			try {
				parsedPayload = JSON.parse( rawData );
			} catch {
				throw new BadRequestException( 'El campo "data" debe contener un JSON válido' );
			}
		}

		const pipe: ValidationPipe = new ValidationPipe({
			whitelist				: true,
			transform				: true,
			forbidNonWhitelisted	: false,
		});

		return await pipe.transform( parsedPayload, {
			type		: 'body',
			metatype	: CreateProductDto,
		});
	}


	#parseAltTexts( rawAltTexts?: string | string[] ): string[] {
		if ( !rawAltTexts ) {
			return [];
		}

		if ( Array.isArray( rawAltTexts ) ) {
			return rawAltTexts.map( ( item: string ): string => String( item ) );
		}

		const trimmed: string = rawAltTexts.trim();
		if ( trimmed.startsWith( '[' ) ) {
			try {
				const parsed: unknown = JSON.parse( trimmed );
				if ( Array.isArray( parsed ) ) {
					return parsed.map( ( item: unknown ): string => String( item ?? '' ) );
				}
			} catch {
				return [ rawAltTexts ];
			}
		}

		return [ rawAltTexts ];
	}


	@Get()
	@ApiOperation({ summary: 'Listar catálogo de productos paginado y filtrado' })
	async findAll( @Query() filters: FilterProductsDto ): Promise<PaginatedProductsResponse> {
		return await this.productsService.findAll( filters );
	}


	@Get( 'featured' )
	@ApiOperation({ summary: 'Listar productos destacados' })
	async findFeatured(): Promise<ProductWithRelations[]> {
		return await this.productsService.findFeatured();
	}


	@Get( 'offers' )
	@ApiOperation({ summary: 'Listar productos en oferta' })
	async findOffers(): Promise<ProductWithRelations[]> {
		return await this.productsService.findOffers();
	}


	@Get( 'export/excel' )
	async exportExcel(
		@Query() filters: FilterProductsDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.productsService.exportToExcel( filters );
		res.set({
			'Content-Type'			: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition'	: 'attachment; filename="productos.xlsx"',
			'Content-Length'		: buffer.length.toString(),
		});
		res.end( buffer );
	}


	@Get( 'export/pdf' )
	async exportPdf(
		@Query() filters: FilterProductsDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.productsService.exportToPdf( filters );
		res.set({
			'Content-Type'			: 'application/pdf',
			'Content-Disposition'	: 'attachment; filename="productos.pdf"',
			'Content-Length'		: buffer.length.toString(),
		});
		res.end( buffer );
	}


	@Get( ':id/images' )
	@ApiOperation({ summary: 'Obtener el pool completo de imágenes de un producto (Admin)' })
	async getPoolImages( @Param( 'id' ) id: string ): Promise<ProductImagePoolItem[]> {
		return await this.productsService.getPoolImages( id );
	}


	@Get( ':idOrSlug' )
	@ApiOperation({ summary: 'Obtener detalle de producto por ID o slug' })
	@ApiQuery({ name: 'includePool', required: false, type: Boolean })
	async findOne(
		@Param( 'idOrSlug' ) idOrSlug: string,
		@Query( 'includePool' ) includePool?: string,
	): Promise<ProductWithRelations> {
		return await this.productsService.findBySlug( idOrSlug, includePool === 'true' );
	}


	@Post( 'create' )
	@UseInterceptors( FilesInterceptor( 'files', ENVS.FILE_MANAGER.UPLOAD_LIMIT, IMAGE_MULTER_OPTIONS ) )
	@ApiConsumes( 'multipart/form-data' )
	@ApiOperation({ summary: 'Crear producto con imágenes (files[]) y variantes mapeadas por tempId' })
	@ApiBody({
		schema	: {
			type		: 'object',
			properties	: {
				files	: {
					type	: 'array',
					items	: { type: 'string', format: 'binary' },
				},
				data	: {
					type		: 'string',
					description	: 'JSON stringificado de CreateProductDto (sin slug, con images[{ tempId, altText? }] alineado a files[])',
				},
			},
		},
	})
	async create(
		@UploadedFiles() files: Express.Multer.File[],
		@Body( 'data' ) rawData: unknown,
	): Promise<ProductWithRelations> {
		const dto: CreateProductDto = await this.#parseAndValidateCreatePayload( rawData );
		return await this.productsService.create( dto, files || [] );
	}


	@Post()
	@UseInterceptors( FilesInterceptor( 'files', ENVS.FILE_MANAGER.UPLOAD_LIMIT, IMAGE_MULTER_OPTIONS ) )
	@ApiConsumes( 'multipart/form-data' )
	@ApiOperation({ summary: 'Crear producto con imágenes (files[]) y variantes mapeadas por tempId' })
	@ApiBody({
		schema	: {
			type		: 'object',
			properties	: {
				files	: {
					type	: 'array',
					items	: { type: 'string', format: 'binary' },
				},
				data	: {
					type		: 'string',
					description	: 'JSON stringificado de CreateProductDto (sin slug, con images[{ tempId, altText? }] alineado a files[])',
				},
			},
		},
	})
	async createDirect(
		@UploadedFiles() files: Express.Multer.File[],
		@Body( 'data' ) rawData: unknown,
	): Promise<ProductWithRelations> {
		const dto: CreateProductDto = await this.#parseAndValidateCreatePayload( rawData );
		return await this.productsService.create( dto, files || [] );
	}


	@Post( ':id/images' )
	@UseInterceptors( FilesInterceptor( 'files', ENVS.FILE_MANAGER.UPLOAD_LIMIT, IMAGE_MULTER_OPTIONS ) )
	@ApiConsumes( 'multipart/form-data' )
	@ApiOperation({ summary: 'Agregar nuevas imágenes al pool de un producto existente' })
	@ApiBody({
		schema	: {
			type		: 'object',
			properties	: {
				files		: {
					type	: 'array',
					items	: { type: 'string', format: 'binary' },
				},
				altTexts	: {
					type		: 'string',
					description	: 'Texto alternativo o JSON array de textos alternativos opcionales',
				},
			},
		},
	})
	async addPoolImages(
		@Param( 'id' ) id: string,
		@UploadedFiles() files: Express.Multer.File[],
		@Body( 'altTexts' ) rawAltTexts?: string | string[],
	): Promise<ProductImagePoolItem[]> {
		const altTexts: string[] = this.#parseAltTexts( rawAltTexts );
		return await this.productsService.addPoolImages( id, files || [], altTexts );
	}


	@Patch( ':id' )
	async update(
		@Param( 'id' ) id: string,
		@Body() dto: UpdateProductDto,
	): Promise<ProductWithRelations> {
		return await this.productsService.update( id, dto );
	}


	@Delete( ':id/variants' )
	@ApiOperation({ summary: 'Eliminar todas las variantes e imágenes del producto para permitir cambio de subcategoría' })
	async deleteAllVariants( @Param( 'id' ) id: string ): Promise<DeleteAllVariantsResult> {
		return await this.productsService.deleteAllVariants( id );
	}


	@Delete( ':id/images/:imageId' )
	@ApiOperation({ summary: 'Eliminar imagen del pool (cascada en variant_images y Cloudinary)' })
	async removePoolImage(
		@Param( 'id' ) id: string,
		@Param( 'imageId' ) imageId: string,
	): Promise<RemoveProductImageResult> {
		return await this.productsService.removePoolImage( id, imageId );
	}


	@Delete( ':id' )
	@ApiOperation({ summary: 'Eliminar producto, sus imágenes en BD y carpeta completa en Cloudinary' })
	async remove( @Param( 'id' ) id: string ): Promise<Product> {
		return await this.productsService.remove( id );
	}

}
