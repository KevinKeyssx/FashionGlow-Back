import { Controller, Post, Patch, Delete, Param, Body, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiHeader, ApiOperation } from '@nestjs/swagger';

import { XSecretGuard } from '../auth/guards/x-secret.guard';
import {
	VariantsService,
	VariantImagesPayload,
	VariantColorOption,
	VariantSizeOption,
	DeleteVariantResult,
} from './variants.service';
import type { ProductVariantWithImages } from '../products/utils/variant-image.helper';
import { AddVariantImageDto, UpdateVariantImageDto } from './dto/variant-image.dto';
import { CreateExistingVariantDto, UpdateExistingVariantDto } from './dto/variant.dto';

@ApiTags( 'Variants' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name		: 'x-secret',
	description	: 'Clave secreta x-secret requerida para autorización',
	required	: true,
})
@UseGuards( XSecretGuard )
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
	async getSizes(
		@Query( 'subcategoryId' ) subcategoryId?: string,
		@Query( 'subcategorySlug' ) subcategorySlug?: string,
	): Promise<VariantSizeOption[]> {
		return await this.variantsService.getSizes( subcategoryId, subcategorySlug );
	}

	@Post()
	@ApiOperation({ summary: 'Crear una nueva variante para un producto existente' })
	async createVariant(
		@Body() dto: CreateExistingVariantDto,
	): Promise<ProductVariantWithImages> {
		return await this.variantsService.createVariant( dto );
	}

	@Patch( ':variantId' )
	@ApiOperation({ summary: 'Actualizar datos de una variante existente' })
	async updateVariant(
		@Param( 'variantId' ) variantId: string,
		@Body() dto: UpdateExistingVariantDto,
	): Promise<ProductVariantWithImages> {
		return await this.variantsService.updateVariant( variantId, dto );
	}

	@Delete( ':variantId' )
	@ApiOperation({ summary: 'Eliminar una variante existente conservando el pool de imágenes' })
	async deleteVariant(
		@Param( 'variantId' ) variantId: string,
	): Promise<DeleteVariantResult> {
		return await this.variantsService.deleteVariant( variantId );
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
