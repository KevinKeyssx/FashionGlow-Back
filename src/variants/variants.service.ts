import {
	Injectable,
	NotFoundException,
	BadRequestException,
	ConflictException,
} from '@nestjs/common';

import { Prisma } from '@prisma/client';

import {
    VariantImageResponse,
	VariantColorSummary,
	VariantSizeSummary,
	ProductVariantWithImages,
	hydrateVariantImages,
	normalizeVariantImages,
}                                                       from '../products/utils/variant-image.helper';
import {
    CreateExistingVariantDto,
    UpdateExistingVariantDto
}                                                       from './dto/variant.dto';
import { PrismaService }                                from '../prisma/prisma.service';
import { validateSizesCompatibilityWithSubcategory }    from '../products/utils/subcategory-size.helper';
import { AddVariantImageDto, UpdateVariantImageDto }    from './dto/variant-image.dto';


export interface DeleteVariantResult {
	deleted   : boolean;
	variantId : string;
}


export interface VariantImagesPayload {
	variantId    : string;
	primaryImage : VariantImageResponse | null;
	images       : VariantImageResponse[];
}


export interface VariantColorOption extends VariantColorSummary {
	count	: number;
}


export interface VariantSizeOption extends VariantSizeSummary {
	count	: number;
}


@Injectable()
export class VariantsService {
	constructor( private readonly prisma: PrismaService ) {}

	async #getHydratedVariantImages(
		variantId: string,
		tx: Prisma.TransactionClient = this.prisma,
	): Promise<VariantImagesPayload> {
		const rawLinks = await tx.variantImage.findMany({
			where	: { variantId },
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
		});

		const { primaryImage, images } = hydrateVariantImages( rawLinks );

		return {
			variantId,
			primaryImage,
			images,
		};
	}

	async #recalculateProductMinPrice(
		productId: string,
		tx: Prisma.TransactionClient = this.prisma,
	): Promise<void> {
		const product = await tx.product.findUnique({
			where	: { id: productId },
			select	: {
				id				: true,
				basePrice		: true,
				discountPrice	: true,
				variants		: {
					select	: {
						price			: true,
						discountPrice	: true,
					},
				},
			},
		});

		if ( !product ) {
			return;
		}

		const fallbackPrice: number = product.discountPrice ?? product.basePrice;
		const effectivePrices: number[] = product.variants.length > 0
			? product.variants.map( ( v ): number => v.discountPrice ?? v.price ?? fallbackPrice )
			: [ fallbackPrice ];
		const minEffectivePrice: number = Math.min( ...effectivePrices );

		await tx.product.update({
			where	: { id: productId },
			data	: { minEffectivePrice },
		});
	}

	async #getHydratedVariant(
		variantId: string,
		tx: Prisma.TransactionClient = this.prisma,
	): Promise<ProductVariantWithImages> {
		const variant = await tx.productVariant.findUnique({
			where	: { id: variantId },
			select	: {
				id				: true,
				productId		: true,
				sku				: true,
				size			: {
					select	: {
						id			: true,
						name		: true,
						sortOrder	: true,
					},
				},
				color			: {
					select	: {
						id			: true,
						name		: true,
						colorFamily	: true,
						hex			: true,
					},
				},
				stock			: true,
				price			: true,
				discountPrice	: true,
				createdAt		: true,
				updatedAt		: true,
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
		});

		if ( !variant ) {
			throw new NotFoundException( `Variante '${ variantId }' no encontrada` );
		}

		const { primaryImage, images } = hydrateVariantImages( variant.images );

		return {
			id				: variant.id,
			productId		: variant.productId,
			sku				: variant.sku,
			size			: variant.size,
			color			: variant.color,
			stock			: variant.stock,
			price			: variant.price,
			discountPrice	: variant.discountPrice,
			createdAt		: variant.createdAt,
			updatedAt		: variant.updatedAt,
			primaryImage,
			images,
		};
	}

	async #validateColorAndSize( colorId?: string, sizeId?: string, subcategoryId?: string ): Promise<void> {
		const [ color, size ] = await Promise.all([
			colorId
				? this.prisma.color.findUnique({
					where	: { id: colorId },
					select	: { id: true, isActive: true },
				})
				: Promise.resolve( null ),
			sizeId
				? this.prisma.size.findUnique({
					where	: { id: sizeId },
					select	: { id: true, name: true, isActive: true },
				})
				: Promise.resolve( null ),
		]);

		if ( colorId && ( !color || !color.isActive ) ) {
			throw new BadRequestException( `El color '${ colorId }' no existe o está inactivo` );
		}

		if ( sizeId && ( !size || !size.isActive ) ) {
			throw new BadRequestException( `La talla '${ sizeId }' no existe o está inactiva` );
		}

		if ( size && subcategoryId ) {
			const compatibility = await validateSizesCompatibilityWithSubcategory(
				this.prisma,
				subcategoryId,
				[ { id: size.id, name: size.name } ],
			);

			if ( !compatibility.compatible ) {
				throw new BadRequestException(
					`La talla '${ size.name }' no está permitida para la subcategoría '${ compatibility.subcategoryName }'`,
				);
			}
		}
	}

	async createVariant( dto: CreateExistingVariantDto ): Promise<ProductVariantWithImages> {
		const [ product, duplicateSku, duplicateCombo ] = await Promise.all([
			this.prisma.product.findUnique({
				where	: { id: dto.productId },
				select	: { id: true, subcategoryId: true },
			}),
			this.prisma.productVariant.findUnique({
				where	: { sku: dto.sku.trim() },
				select	: { id: true },
			}),
			this.prisma.productVariant.findUnique({
				where	: {
					productId_colorId_sizeId	: {
						productId	: dto.productId,
						colorId		: dto.colorId,
						sizeId		: dto.sizeId,
					},
				},
				select	: { id: true },
			}),
		]);

		if ( !product ) {
			throw new NotFoundException( `Producto '${ dto.productId }' no encontrado` );
		}

		if ( duplicateSku ) {
			throw new ConflictException( `Ya existe una variante con el SKU '${ dto.sku }'` );
		}

		if ( duplicateCombo ) {
			throw new ConflictException( 'Ya existe una variante con esa misma combinación de color y talla en el producto' );
		}

		await this.#validateColorAndSize( dto.colorId, dto.sizeId, product.subcategoryId );

		const { images: imagesInput, ...variantData } = dto;

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<ProductVariantWithImages> => {
			const createdVariant = await tx.productVariant.create({
				data	: {
					...variantData,
					sku	: variantData.sku.trim(),
				},
			});

			if ( imagesInput && imagesInput.length > 0 ) {
				const uniqueImageIds: string[] = Array.from( new Set( imagesInput.map( ( i ): string => i.imageId ) ) );
				const validImages = await tx.productImage.findMany({
					where	: {
						id			: { in: uniqueImageIds },
						productId	: dto.productId,
					},
					select	: { id: true },
				});

				const validSet: Set<string> = new Set( validImages.map( ( img ): string => img.id ) );
				const normalized = normalizeVariantImages(
					imagesInput
						.filter( ( item ): boolean => validSet.has( item.imageId ) )
						.map( ( item, index: number ) => ({
							imageId		: item.imageId,
							position	: item.position ?? index,
							isPrimary	: Boolean( item.isPrimary ),
						}) )
				);

				if ( normalized.length > 0 ) {
					await tx.variantImage.createMany({
						data	: normalized.map( ( item ) => ({
							variantId	: createdVariant.id,
							imageId		: item.imageId,
							position	: item.position,
							isPrimary	: item.isPrimary,
						}) ),
					});
				}
			}

			await this.#recalculateProductMinPrice( dto.productId, tx );

			return await this.#getHydratedVariant( createdVariant.id, tx );
		});
	}

	async updateVariant( variantId: string, dto: UpdateExistingVariantDto ): Promise<ProductVariantWithImages> {
		const existing = await this.prisma.productVariant.findUnique({
			where	: { id: variantId },
			select	: {
				id			: true,
				productId	: true,
				sku			: true,
				colorId		: true,
				sizeId		: true,
				product		: {
					select	: { subcategoryId: true },
				},
			},
		});

		if ( !existing ) {
			throw new NotFoundException( `Variante '${ variantId }' no encontrada` );
		}

		if ( dto.sku && dto.sku.trim() !== existing.sku ) {
			const duplicate = await this.prisma.productVariant.findUnique({
				where	: { sku: dto.sku.trim() },
				select	: { id: true },
			});

			if ( duplicate ) {
				throw new ConflictException( `Ya existe una variante con el SKU '${ dto.sku }'` );
			}
		}

		await this.#validateColorAndSize( dto.colorId, dto.sizeId, existing.product.subcategoryId );

		const targetColorId: string = dto.colorId ?? existing.colorId;
		const targetSizeId: string = dto.sizeId ?? existing.sizeId;

		if ( targetColorId !== existing.colorId || targetSizeId !== existing.sizeId ) {
			const duplicateCombo = await this.prisma.productVariant.findUnique({
				where	: {
					productId_colorId_sizeId	: {
						productId	: existing.productId,
						colorId		: targetColorId,
						sizeId		: targetSizeId,
					},
				},
				select	: { id: true },
			});

			if ( duplicateCombo ) {
				throw new ConflictException( 'Ya existe otra variante con esa misma combinación de color y talla en el producto' );
			}
		}

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<ProductVariantWithImages> => {
			await tx.productVariant.update({
				where	: { id: variantId },
				data	: {
					...dto,
					...( dto.sku ? { sku: dto.sku.trim() } : {} ),
				},
			});

			await this.#recalculateProductMinPrice( existing.productId, tx );

			return await this.#getHydratedVariant( variantId, tx );
		});
	}

	async deleteVariant( variantId: string ): Promise<DeleteVariantResult> {
		const existing = await this.prisma.productVariant.findUnique({
			where	: { id: variantId },
			select	: {
				id			: true,
				productId	: true,
			},
		});

		if ( !existing ) {
			throw new NotFoundException( `Variante '${ variantId }' no encontrada` );
		}

		await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<void> => {
			await tx.productVariant.delete({
				where	: { id: variantId },
			});

			await this.#recalculateProductMinPrice( existing.productId, tx );
		});

		return {
			deleted	: true,
			variantId,
		};
	}

	async addImage( variantId: string, dto: AddVariantImageDto ): Promise<VariantImagesPayload> {
		const [ variant, image, duplicate ] = await Promise.all([
			this.prisma.productVariant.findUnique({ where: { id: variantId } }),
			this.prisma.productImage.findUnique({ where: { id: dto.imageId } }),
			this.prisma.variantImage.findUnique({
				where	: {
					variantId_imageId	: {
						variantId,
						imageId	: dto.imageId,
					},
				},
			}),
		]);

		if ( !variant ) {
			throw new NotFoundException( `Variante '${ variantId }' no encontrada` );
		}

		if ( !image ) {
			throw new NotFoundException( `Imagen '${ dto.imageId }' no encontrada` );
		}

		if ( image.productId !== null && image.productId !== variant.productId ) {
			throw new BadRequestException( 'La imagen no pertenece al producto de esta variante' );
		}

		if ( duplicate ) {
			throw new ConflictException( 'La imagen ya está asociada a esta variante' );
		}

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<VariantImagesPayload> => {
			const existing = await tx.variantImage.findMany({
				where	: { variantId },
				orderBy	: { position: 'asc' },
			});

			const hasExistingPrimary: boolean = existing.some( ( item ): boolean => item.isPrimary );
			const shouldBePrimary: boolean = existing.length === 0
				? true
				: Boolean( dto.isPrimary ) || !hasExistingPrimary;

			if ( shouldBePrimary && existing.length > 0 ) {
				await tx.variantImage.updateMany({
					where	: { variantId },
					data	: { isPrimary: false },
				});
			}

			await tx.variantImage.create({
				data	: {
					variantId,
					imageId		: dto.imageId,
					position	: dto.position ?? existing.length,
					isPrimary	: shouldBePrimary,
				},
			});

			return await this.#getHydratedVariantImages( variantId, tx );
		});
	}

	async updateImage(
		variantId: string,
		imageId: string,
		dto: UpdateVariantImageDto,
	): Promise<VariantImagesPayload> {
		const existing = await this.prisma.variantImage.findUnique({
			where	: {
				variantId_imageId	: {
					variantId,
					imageId,
				},
			},
		});

		if ( !existing ) {
			throw new NotFoundException( `Relación entre variante '${ variantId }' e imagen '${ imageId }' no encontrada` );
		}

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<VariantImagesPayload> => {
			if ( dto.isPrimary === true ) {
				await tx.variantImage.updateMany({
					where	: { variantId },
					data	: { isPrimary: false },
				});
			}

			await tx.variantImage.update({
				where	: {
					variantId_imageId	: {
						variantId,
						imageId,
					},
				},
				data	: {
					position	: dto.position ?? existing.position,
					isPrimary	: dto.isPrimary ?? existing.isPrimary,
				},
			});

			const allLinks = await tx.variantImage.findMany({
				where	: { variantId },
				orderBy	: { position: 'asc' },
			});

			const hasPrimary: boolean = allLinks.some( ( item ): boolean => item.isPrimary );
			if ( !hasPrimary && allLinks.length > 0 ) {
				await tx.variantImage.update({
					where	: {
						variantId_imageId	: {
							variantId,
							imageId	: allLinks[ 0 ].imageId,
						},
					},
					data	: { isPrimary: true },
				});
			}

			return await this.#getHydratedVariantImages( variantId, tx );
		});
	}

	async removeImage( variantId: string, imageId: string ): Promise<VariantImagesPayload> {
		const existing = await this.prisma.variantImage.findUnique({
			where	: {
				variantId_imageId	: {
					variantId,
					imageId,
				},
			},
		});

		if ( !existing ) {
			throw new NotFoundException( `Relación entre variante '${ variantId }' e imagen '${ imageId }' no encontrada` );
		}

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<VariantImagesPayload> => {
			await tx.variantImage.delete({
				where	: {
					variantId_imageId	: {
						variantId,
						imageId,
					},
				},
			});

			if ( existing.isPrimary ) {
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

			return await this.#getHydratedVariantImages( variantId, tx );
		});
	}

	async getColors(): Promise<VariantColorOption[]> {
		const colors = await this.prisma.color.findMany({
			where	: {
				isActive	: true,
				variants	: {
					some	: {
						product	: {
							isActive	: true,
						},
					},
				},
			},
			select	: {
				id			: true,
				name		: true,
				colorFamily	: true,
				hex			: true,
				_count		: {
					select	: {
						variants	: {
							where	: {
								product	: {
									isActive	: true,
								},
							},
						},
					},
				},
			},
			orderBy	: [
				{ colorFamily	: 'asc' },
				{ name			: 'asc' },
			],
		});

		return colors.map( ( c ): VariantColorOption => ({
			id			: c.id,
			name		: c.name,
			colorFamily	: c.colorFamily,
			hex			: c.hex,
			count		: c._count.variants,
		}) );
	}

	async getSizes( subcategoryId?: string, subcategorySlug?: string ): Promise<VariantSizeOption[]> {
		const productFilter: Prisma.ProductWhereInput = {
			isActive	: true,
			...( subcategoryId ? { subcategoryId } : {} ),
			...( subcategorySlug ? { subcategory: { slug: subcategorySlug } } : {} ),
		};

		const sizes = await this.prisma.size.findMany({
			where	: {
				isActive	: true,
				variants	: {
					some	: {
						product	: productFilter,
					},
				},
			},
			select	: {
				id			: true,
				name		: true,
				sortOrder	: true,
				_count		: {
					select	: {
						variants	: {
							where	: {
								product	: productFilter,
							},
						},
					},
				},
			},
			orderBy	: [
				{ sortOrder	: 'asc' },
				{ name		: 'asc' },
			],
		});

		return sizes.map( ( s ): VariantSizeOption => ({
			id			: s.id,
			name		: s.name,
			sortOrder	: s.sortOrder,
			count		: s._count.variants,
		}) );
	}
}
