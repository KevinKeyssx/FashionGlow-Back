import {
	Injectable,
	NotFoundException,
	BadRequestException,
	ConflictException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import {
	VariantImageResponse,
	hydrateVariantImages,
} from '../products/utils/variant-image.helper';
import { AddVariantImageDto, UpdateVariantImageDto } from './dto/variant-image.dto';

export interface VariantImagesPayload {
	variantId    : string;
	primaryImage : VariantImageResponse | null;
	images       : VariantImageResponse[];
}

export interface VariantColorOption {
	colorFamily : string;
	colorName   : string;
	colorHex    : string;
	count       : number;
}

export interface VariantSizeOption {
	size      : string;
	sizeOrder : number;
	count     : number;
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
		const groups = await this.prisma.productVariant.groupBy({
			by    : [ 'colorFamily', 'colorName', 'colorHex' ],
			where : {
				product : {
					isActive : true,
				},
			},
			_count : {
				id : true,
			},
			orderBy : {
				colorFamily : 'asc',
			},
		});

		return groups.map( ( g ): VariantColorOption => ({
			colorFamily : g.colorFamily,
			colorName   : g.colorName,
			colorHex    : g.colorHex,
			count       : g._count.id,
		}) );
	}

	async getSizes(): Promise<VariantSizeOption[]> {
		const groups = await this.prisma.productVariant.groupBy({
			by    : [ 'size', 'sizeOrder' ],
			where : {
				product : {
					isActive : true,
				},
			},
			_count : {
				id : true,
			},
			orderBy : {
				sizeOrder : 'asc',
			},
		});

		return groups.map( ( g ): VariantSizeOption => ({
			size      : g.size,
			sizeOrder : g.sizeOrder,
			count     : g._count.id,
		}) );
	}
}
