import { Controller, Post, Patch, Delete, Param, Body, Get } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

import {
	VariantsService,
	VariantImagesPayload,
	VariantColorOption,
	VariantSizeOption,
} from './variants.service';
import { AddVariantImageDto, UpdateVariantImageDto } from './dto/variant-image.dto';

@ApiTags( 'Variants' )
@Controller( 'variants' )
export class VariantsController {
	constructor( private readonly variantsService: VariantsService ) {}

	@Get( 'colors' )
	@ApiOperation({ summary: 'Listar colores únicos disponibles en variantes activas' })
	async getColors(): Promise<VariantColorOption[]> {
		return await this.variantsService.getColors();
	}

	@Get( 'sizes' )
	@ApiOperation({ summary: 'Listar tallas únicas disponibles en variantes activas' })
	async getSizes(): Promise<VariantSizeOption[]> {
		return await this.variantsService.getSizes();
	}

	@Post( ':variantId/images' )
	@ApiOperation({ summary: 'Asociar una imagen existente del pool a una variante' })
	async addImage(
		@Param( 'variantId' ) variantId: string,
		@Body() dto: AddVariantImageDto,
	): Promise<VariantImagesPayload> {
		return await this.variantsService.addImage( variantId, dto );
	}

	@Patch( ':variantId/images/:imageId' )
	@ApiOperation({ summary: 'Actualizar position o isPrimary de una imagen asociada a una variante' })
	async updateImage(
		@Param( 'variantId' ) variantId: string,
		@Param( 'imageId' ) imageId: string,
		@Body() dto: UpdateVariantImageDto,
	): Promise<VariantImagesPayload> {
		return await this.variantsService.updateImage( variantId, imageId, dto );
	}

	@Delete( ':variantId/images/:imageId' )
	@ApiOperation({ summary: 'Desvincular una imagen de una variante sin eliminarla de product_images' })
	async removeImage(
		@Param( 'variantId' ) variantId: string,
		@Param( 'imageId' ) imageId: string,
	): Promise<VariantImagesPayload> {
		return await this.variantsService.removeImage( variantId, imageId );
	}
}
