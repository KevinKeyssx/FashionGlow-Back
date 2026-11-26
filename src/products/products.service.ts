import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

import {
	Product,
	Gender,
	Prisma,
} from '@prisma/client';

import { PrismaService }        from '../prisma/prisma.service';
import { ExportService }        from '../common/export/export.service';
import { FilterProductsDto }    from './dto/filter-products.dto';
import {
	CreateProductDto,
	CreateVariantImageFileDto,
}                               from './dto/create-product.dto';
import { UpdateProductDto }     from './dto/update-product.dto';
import {
	ProductVariantWithImages,
	ProductImagePoolItem,
	hydrateVariantImages,
	normalizeVariantImages,
	uploadImageToStorageHook,
	deleteImageFromStorageHook,
}                               from './utils/variant-image.helper';


export interface ProductBrandSummary {
	id		: string;
	name	: string;
	slug	: string;
}


export interface ProductCategorySummary {
	id		: string;
	name	: string;
	slug	: string;
}


export interface ProductSubcategorySummary {
	id		: string;
	name	: string;
	slug	: string;
}


export interface ProductAttributeDefinitionSummary {
	id		: string;
	name	: string;
	slug	: string;
}


export interface ProductAttributeOptionSummary {
	id				: string;
	displayValue	: string;
	filterSlug		: string;
}


export interface ProductAttributeWithDetails {
	definition	: ProductAttributeDefinitionSummary | null;
	option		: ProductAttributeOptionSummary | null;
}


export interface ProductWithRelations {
	id					: string;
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
	createdAt			: Date;
	brand				: ProductBrandSummary;
	subcategory			: ProductSubcategorySummary | null;
	category			: ProductCategorySummary | null;
	variants			: ProductVariantWithImages[];
	images?				: ProductImagePoolItem[];
	attributes?			: ProductAttributeWithDetails[];
}


export interface RemoveProductImageResult {
	deleted	: boolean;
	imageId	: string;
}


export interface PaginatedProductsResponse {
	products	: ProductWithRelations[];
	totalCount	: number;
	totalPages	: number;
	page		: number;
	pageSize	: number;
}


export interface ProductExportFormattedItem {
	slug			: string;
	name			: string;
	gender			: string;
	category		: string;
	subcategory		: string;
	brand			: string;
	basePrice		: string;
	discountPrice	: string;
	stockTotal		: number;
	sizes			: string;
	colors			: string;
	isActive		: string;
	createdAt		: string;
}


@Injectable()
export class ProductsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly exportService: ExportService,
	) {}


	#mapProductToHydrated( p: any, includePool = false ): ProductWithRelations {
		const { images: poolImages, subcategory, attributes, ...rest } = p;
		const { category, ...cleanSubcategory } = subcategory || {};

		const hydratedVariants: ProductVariantWithImages[] = ( p.variants || [] ).map( ( v: any ): ProductVariantWithImages => {
			const { primaryImage, images } = hydrateVariantImages( v.images || [] );

			return {
				...v,
				primaryImage,
				images,
			};
		});

		const hydrated: ProductWithRelations = {
			...rest,
			subcategory	: cleanSubcategory?.id ? cleanSubcategory : null,
			category	: category ?? null,
			variants	: hydratedVariants,
		};

		if ( attributes !== undefined ) {
			hydrated.attributes = attributes.map( ( a: any ): ProductAttributeWithDetails => {
				const { definition, ...optionData } = a.option || {};

				return {
					definition	: definition ?? null,
					option		: optionData?.id ? optionData : null,
				};
			});
		}

		if ( includePool ) {
			hydrated.images = poolImages || [];
		}

		return hydrated;
	}


	#buildProductSelect( includePool = false, includeAttributes = false ): Prisma.ProductSelect {
		const selectConfig: Prisma.ProductSelect = {
			id					: true,
			name				: true,
			slug				: true,
			description			: true,
			gender				: true,
			basePrice			: true,
			discountPrice		: true,
			minEffectivePrice	: true,
			searchKeywords		: true,
			isFeatured			: true,
			isActive			: true,
			createdAt			: true,
			variants			: {
				orderBy	: { sizeOrder: 'asc' },
				select	: {
					id				: true,
					sku				: true,
					size			: true,
					sizeOrder		: true,
					colorName		: true,
					colorFamily		: true,
					colorHex		: true,
					stock			: true,
					price			: true,
					discountPrice	: true,
					images			: {
						orderBy	: { position: 'asc' },
						select	: {
							position	: true,
							isPrimary	: true,
							image		: {
								select	: {
									id		: true,
									url		: true,
									altText	: true,
								},
							},
						},
					},
				},
			},
			brand				: {
				select	: {
					id		: true,
					name	: true,
					slug	: true,
				},
			},
			subcategory			: {
				select	: {
					id			: true,
					name		: true,
					slug		: true,
					category	: {
						select	: {
							id		: true,
							name	: true,
							slug	: true,
						},
					},
				},
			},
		};

		if ( includeAttributes ) {
			selectConfig.attributes = {
				select	: {
					option	: {
						select	: {
							id				: true,
							displayValue	: true,
							filterSlug		: true,
							definition		: {
								select	: {
									id		: true,
									name	: true,
									slug	: true,
								},
							},
						},
					},
				},
			};
		}

		if ( includePool ) {
			selectConfig.images = {
				orderBy	: { createdAt: 'asc' },
				select	: {
					id			: true,
					productId	: true,
					url			: true,
					altText		: true,
					createdAt	: true,
					updatedAt	: true,
				},
			};
		}

		return selectConfig;
	}


    #buildWhereClause( filters: FilterProductsDto ): Prisma.ProductWhereInput {
		const andConditions: Prisma.ProductWhereInput[] = [];

		if ( filters.status === 'ALL' ) {
			// No se aplica restricción sobre isActive
		} else if ( filters.status === 'INACTIVE' ) {
			andConditions.push({ isActive: false });
		} else {
			andConditions.push({ isActive: true });
		}

		if ( filters.query ) {
			const q = filters.query.trim();

            andConditions.push({
				OR	: [
					{ name: { contains: q, mode: 'insensitive' } },
					{ description: { contains: q, mode: 'insensitive' } },
					{ brand: { name: { contains: q, mode: 'insensitive' } } },
					{ subcategory: { name: { contains: q, mode: 'insensitive' } } },
					{ subcategory: { category: { name: { contains: q, mode: 'insensitive' } } } },
				],
			});
		}

		if ( filters.categorySlug ) {
			andConditions.push({
				subcategory	: {
					category	: {
						slug	: filters.categorySlug,
					},
				},
			});
		}

		if ( filters.subcategorySlug ) {
			andConditions.push({
				subcategory	: {
					slug	: filters.subcategorySlug,
				},
			});
		}

		if ( filters.genders && filters.genders.length > 0 ) {
			andConditions.push({
				gender	: {
					in	: filters.genders as Gender[],
				},
			});
		}

		if ( filters.brandSlugs && filters.brandSlugs.length > 0 ) {
			andConditions.push({
				brand	: {
					slug	: {
						in	: filters.brandSlugs,
					},
				},
			});
		}

		if ( filters.colorFamilies && filters.colorFamilies.length > 0 ) {
			andConditions.push({
				variants	: {
					some	: {
						colorFamily	: {
							in	: filters.colorFamilies,
						},
					},
				},
			});
		}

		if ( filters.sizes && filters.sizes.length > 0 ) {
			andConditions.push({
				variants	: {
					some	: {
						size	: {
							in	: filters.sizes,
						},
						stock	: {
							gt	: 0,
						},
					},
				},
			});
		}

		if ( filters.priceMin !== undefined && filters.priceMin !== null ) {
			andConditions.push({
				minEffectivePrice	: {
					gte	: filters.priceMin,
				},
			});
		}

		if ( filters.priceMax !== undefined && filters.priceMax !== null ) {
			andConditions.push({
				minEffectivePrice	: {
					lte	: filters.priceMax,
				},
			});
		}

		if ( filters.onlyOnSale ) {
			andConditions.push({
				discountPrice	: {
					not	: null,
				},
			});
		}

		if ( filters.onlyInStock ) {
			andConditions.push({
				variants	: {
					some	: {
						stock	: {
							gt	: 0,
						},
					},
				},
			});
		}

		if ( filters.attributes && Object.keys( filters.attributes ).length > 0 ) {
			for ( const [ defSlug, values ] of Object.entries( filters.attributes ) ) {
				if ( !values || values.length === 0 ) continue;

				andConditions.push({
					attributes	: {
						some	: {
							option	: {
								filterSlug	: {
									in	: values,
								},
								definition	: {
									slug	: defSlug,
								},
							},
						},
					},
				});
			}
		}

		return {
			AND	: andConditions,
		};
	}


    #buildOrderBy( sort?: string ): Prisma.ProductOrderByWithRelationInput {
		switch ( sort ) {
			case 'precio-asc'	: return { minEffectivePrice: 'asc' };
			case 'precio-desc'	: return { minEffectivePrice: 'desc' };
			case 'nombre-asc'	: return { name: 'asc' };
			case 'nombre-desc'	: return { name: 'desc' };
			case 'recientes'	: return { createdAt: 'desc' };
			default				: return { isFeatured: 'desc' };
		}
	}


	async findAll( filters: FilterProductsDto ): Promise<PaginatedProductsResponse> {
		const pageSize  = filters.pageSize || 24;
		const page      = filters.page || 1;
		const skip      = ( page - 1 ) * pageSize;
		const where     = this.#buildWhereClause( filters );
		const orderBy   = this.#buildOrderBy( filters.sort );

		const [ rawProducts, totalCount ] = await Promise.all([
			this.prisma.product.findMany({
				where,
				take	: pageSize,
				skip,
				orderBy,
				select	: this.#buildProductSelect( false, false ),
			}),
			this.prisma.product.count({ where }),
		]);

		const products = rawProducts.map( ( p ): ProductWithRelations => this.#mapProductToHydrated( p ) );
		const totalPages = Math.max( 1, Math.ceil( totalCount / pageSize ) );

		return {
			products,
			totalCount,
			totalPages,
			page,
			pageSize,
		};
	}


	async findBySlug( slug: string, includePool = false ): Promise<ProductWithRelations> {
		const rawProduct = await this.prisma.product.findFirst({
			where	: {
				OR	: [
					{ slug },
					{ id: slug },
				],
			},
			select	: this.#buildProductSelect( includePool, true ),
		});

		if ( !rawProduct ) {
			throw new NotFoundException( `Producto '${ slug }' no encontrado` );
		}

		return this.#mapProductToHydrated( rawProduct, includePool );
	}


	async findFeatured( limit = 8 ): Promise<ProductWithRelations[]> {
		const rawProducts = await this.prisma.product.findMany({
			where	: {
				isFeatured	: true,
				isActive	: true,
			},
			take	: limit,
			select	: this.#buildProductSelect( false, false ),
		});

		return rawProducts.map( ( p ): ProductWithRelations => this.#mapProductToHydrated( p ) );
	}


	async findOffers( limit = 8 ): Promise<ProductWithRelations[]> {
		const rawProducts = await this.prisma.product.findMany({
			where	: {
				discountPrice	: { not: null },
				isActive		: true,
			},
			take	: limit,
			select	: this.#buildProductSelect( false, false ),
		});

		return rawProducts.map( ( p ): ProductWithRelations => this.#mapProductToHydrated( p ) );
	}


	async create(
		dto: CreateProductDto,
		files: Express.Multer.File[] = [],
	): Promise<ProductWithRelations> {
		for ( const variantDto of dto.variants || [] ) {
			for ( const img of variantDto.images || [] ) {
				if ( img.fileIndex >= files.length ) {
					throw new BadRequestException(
						`El fileIndex ${ img.fileIndex } en la variante '${ variantDto.sku }' excede los ${ files.length } archivo(s) subidos`,
					);
				}
			}
		}

		const altTextByIndex: Map<number, string | null> = new Map();

		( dto.images || [] ).forEach( ( meta, idx: number ): void => {
			if ( meta.altText !== undefined ) {
				altTextByIndex.set( idx, meta.altText );
			}
		});

		for ( const variantDto of dto.variants || [] ) {
			for ( const img of variantDto.images || [] ) {
				if ( img.altText !== undefined && !altTextByIndex.has( img.fileIndex ) ) {
					altTextByIndex.set( img.fileIndex, img.altText );
				}
			}
		}

		const { images: _imagesMeta, variants, attributeOptionIds, ...productData } = dto;

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<ProductWithRelations> => {
			const createdProduct = await tx.product.create({
				data	: productData,
			});

			const createdImageIds: string[] = [];

			for ( let idx: number = 0; idx < files.length; idx++ ) {
				const file: Express.Multer.File = files[ idx ];
				const url: string = await uploadImageToStorageHook( file, createdProduct.id );

				const createdImage = await tx.productImage.create({
					data	: {
						productId	: createdProduct.id,
						url,
						altText		: altTextByIndex.get( idx ) ?? null,
					},
				});

				createdImageIds.push( createdImage.id );
			}

			for ( const variantDto of variants || [] ) {
				const { images: variantImagesInput, ...variantData } = variantDto;

				const createdVariant = await tx.productVariant.create({
					data	: {
						...variantData,
						productId	: createdProduct.id,
					},
				});

				if ( variantImagesInput && variantImagesInput.length > 0 ) {
					const seenIndexes: Set<number> = new Set();
					const uniqueInputs: CreateVariantImageFileDto[] = variantImagesInput.filter( ( item ): boolean => {
						if ( seenIndexes.has( item.fileIndex ) ) {
							return false;
						}
						seenIndexes.add( item.fileIndex );
						return true;
					});

					const normalized = normalizeVariantImages( uniqueInputs );

					await tx.variantImage.createMany({
						data	: normalized.map( ( item ) => ({
							variantId	: createdVariant.id,
							imageId		: createdImageIds[ item.fileIndex ],
							position	: item.position,
							isPrimary	: item.isPrimary,
						}) ),
					});
				}
			}

			if ( attributeOptionIds && attributeOptionIds.length > 0 ) {
				await tx.productAttribute.createMany({
					data	: attributeOptionIds.map( ( attributeOptionId: string ) => ({
						productId	: createdProduct.id,
						attributeOptionId,
					}) ),
				});
			}

			const fullProduct = await tx.product.findUnique({
				where	: { id: createdProduct.id },
				select	: this.#buildProductSelect( true, true ),
			});

			return this.#mapProductToHydrated( fullProduct, true );
		});
	}


	async getPoolImages( productId: string ): Promise<ProductImagePoolItem[]> {
		const product = await this.prisma.product.findUnique({
			where	: { id: productId },
			select	: { id: true },
		});

		if ( !product ) {
			throw new NotFoundException( `Producto '${ productId }' no encontrado` );
		}

		return await this.prisma.productImage.findMany({
			where	: { productId },
			orderBy	: { createdAt: 'asc' },
		});
	}


	async addPoolImages(
		productId: string,
		files: Express.Multer.File[],
		altTexts: string[] = [],
	): Promise<ProductImagePoolItem[]> {
		const product = await this.prisma.product.findUnique({
			where	: { id: productId },
			select	: { id: true },
		});

		if ( !product ) {
			throw new NotFoundException( `Producto '${ productId }' no encontrado` );
		}

		if ( !files || files.length === 0 ) {
			throw new BadRequestException( 'Debe enviar al menos un archivo de imagen en "files"' );
		}

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<ProductImagePoolItem[]> => {
			const createdImages: ProductImagePoolItem[] = [];

			for ( let idx: number = 0; idx < files.length; idx++ ) {
				const file: Express.Multer.File = files[ idx ];
				const url: string = await uploadImageToStorageHook( file, productId );

				const created = await tx.productImage.create({
					data	: {
						productId,
						url,
						altText	: altTexts[ idx ] || null,
					},
				});

				createdImages.push( created );
			}

			return createdImages;
		});
	}


	async removePoolImage( productId: string, imageId: string ): Promise<RemoveProductImageResult> {
		const image = await this.prisma.productImage.findUnique({
			where	: { id: imageId },
		});

		if ( !image || image.productId !== productId ) {
			throw new NotFoundException( `Imagen '${ imageId }' no encontrada para el producto '${ productId }'` );
		}

		await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<void> => {
			const primaryAffected = await tx.variantImage.findMany({
				where	: {
					imageId,
					isPrimary	: true,
				},
				select	: { variantId: true },
			});

			await tx.productImage.delete({
				where	: { id: imageId },
			});

			for ( const { variantId } of primaryAffected ) {
				const remaining = await tx.variantImage.findMany({
					where	: { variantId },
					orderBy	: { position: 'asc' },
				});

				if ( remaining.length > 0 && !remaining.some( ( item ): boolean => item.isPrimary ) ) {
					await tx.variantImage.update({
						where	: {
							variantId_imageId	: {
								variantId,
								imageId	: remaining[ 0 ].imageId,
							},
						},
						data	: { isPrimary: true },
					});
				}
			}
		});

		await deleteImageFromStorageHook( image.url );

		return {
			deleted	: true,
			imageId,
		};
	}


	async update( id: string, dto: UpdateProductDto ): Promise<Product> {
		await this.findBySlug( id );
		return await this.prisma.product.update({
			where	: { id },
			data	: dto,
		});
	}


	async remove( id: string ): Promise<Product> {
		await this.findBySlug( id );
		return await this.prisma.product.delete({
			where	: { id },
		});
	}


	async #getProductsForExport( filters: FilterProductsDto ): Promise<any[]> {
		const where = this.#buildWhereClause( filters );
		const orderBy = this.#buildOrderBy( filters.sort );

		return await this.prisma.product.findMany({
			where,
			orderBy,
			take	: 5000,
			select	: {
				slug			: true,
				name			: true,
				gender			: true,
				basePrice		: true,
				discountPrice	: true,
				isActive		: true,
				createdAt		: true,
				brand			: {
					select	: { name: true },
				},
				subcategory		: {
					select	: {
						name		: true,
						category	: {
							select	: { name: true },
						},
					},
				},
				variants		: {
					orderBy	: { sizeOrder: 'asc' },
					select	: {
						stock		: true,
						size		: true,
						colorName	: true,
						colorFamily	: true,
					},
				},
			},
		});
	}


	#mapProductsForExport( products: any[] ): ProductExportFormattedItem[] {
		return products.map( ( p: any ): ProductExportFormattedItem => {
			const stockTotal: number = ( p.variants || [] ).reduce(
				( sum: number, v: any ): number => sum + ( Number( v.stock ) || 0 ),
				0,
			);
			const sizes: string = Array.from(
				new Set( ( p.variants || [] ).map( ( v: any ): string => v.size ).filter( Boolean ) ),
			).join( ', ' ) || '-';
			const colors: string = Array.from(
				new Set( ( p.variants || [] ).map( ( v: any ): string => v.colorName || v.colorFamily ).filter( Boolean ) ),
			).join( ', ' ) || '-';

			return {
				slug			: p.slug,
				name			: p.name || 'Sin nombre',
				gender			: p.gender || '-',
				category		: p.subcategory?.category?.name || 'N/A',
				subcategory		: p.subcategory?.name || 'N/A',
				brand			: p.brand?.name || 'N/A',
				basePrice		: `$${ Number( p.basePrice ).toLocaleString( 'es-CL' ) }`,
				discountPrice	: p.discountPrice ? `$${ Number( p.discountPrice ).toLocaleString( 'es-CL' ) }` : '-',
				stockTotal,
				sizes,
				colors,
				isActive		: p.isActive ? 'Activo' : 'Inactivo',
				createdAt		: new Date( p.createdAt ).toLocaleDateString( 'es-CL' ),
			};
		});
	}


	async exportToExcel( filters: FilterProductsDto ): Promise<Buffer> {
		const products: any[] = await this.#getProductsForExport( filters );
		const data: ProductExportFormattedItem[] = this.#mapProductsForExport( products );

		return await this.exportService.generateExcel({
			sheetName	: 'Productos',
			columns		: [
				{ header: 'ID / Slug', key: 'slug', width: 25 },
				{ header: 'Nombre Prenda', key: 'name', width: 32 },
				{ header: 'Género', key: 'gender', width: 14 },
				{ header: 'Categoría', key: 'category', width: 20 },
				{ header: 'Subcategoría', key: 'subcategory', width: 20 },
				{ header: 'Marca', key: 'brand', width: 18 },
				{ header: 'Precio Base', key: 'basePrice', width: 16 },
				{ header: 'Precio Oferta', key: 'discountPrice', width: 16 },
				{ header: 'Stock Total', key: 'stockTotal', width: 14 },
				{ header: 'Tallas', key: 'sizes', width: 20 },
				{ header: 'Colores', key: 'colors', width: 22 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Fecha Creación', key: 'createdAt', width: 16 },
			],
			data,
		});
	}


	async exportToPdf( filters: FilterProductsDto ): Promise<Buffer> {
		const products: any[] = await this.#getProductsForExport( filters );
		const formatted: ProductExportFormattedItem[] = this.#mapProductsForExport( products );

		const rows: any[][] = formatted.map( ( item: ProductExportFormattedItem ) => [
			{ text: item.name, fontSize: 8 },
			{ text: item.gender, fontSize: 7, alignment: 'center' },
			{ text: item.category, fontSize: 7 },
			{ text: item.subcategory, fontSize: 7 },
			{ text: item.brand, fontSize: 7 },
			{ text: item.basePrice, fontSize: 7, alignment: 'right' },
			{ text: item.discountPrice, fontSize: 7, alignment: 'right' },
			{ text: item.stockTotal.toString(), fontSize: 7, alignment: 'center' },
			{ text: item.sizes, fontSize: 7 },
			{ text: item.colors, fontSize: 7 },
			{ text: item.isActive, fontSize: 7, alignment: 'center' },
		] );

		return await this.exportService.generatePdf({
			title			: 'Fashion Glow - Catálogo de Productos',
			headers			: [ 'Nombre Prenda', 'Género', 'Categoría', 'Subcategoría', 'Marca', 'Precio Base', 'Precio Oferta', 'Stock', 'Tallas', 'Colores', 'Estado' ],
			widths			: [ '*', 45, 65, 65, 60, 55, 55, 35, 65, 75, 45 ],
			rows,
			pageOrientation	: 'landscape',
			pageSize		: 'A4',
		});
	}
}
