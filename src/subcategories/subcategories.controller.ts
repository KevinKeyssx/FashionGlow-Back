import { Controller, Get, Post, Patch, Put, Delete, Param, Query, Body, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiHeader, ApiOperation } from '@nestjs/swagger';
import type { Response } from 'express';
import { Subcategory } from '@prisma/client';

import { XSecretGuard }                                 from '../auth/guards/x-secret.guard';
import { SubcategoriesService, SubcategoryWithRelations } from './subcategories.service';
import { CreateSubcategoryDto }                         from './dto/create-subcategory.dto';
import { UpdateSubcategoryDto }                         from './dto/update-subcategory.dto';
import { FilterSubcategoriesDto }                       from './dto/filter-subcategories.dto';
import { SetSubcategorySizesDto }                       from './dto/set-subcategory-sizes.dto';

@ApiTags( 'Subcategories' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name		: 'x-secret',
	description	: 'Clave secreta x-secret requerida para autorización',
	required	: true,
})
@UseGuards( XSecretGuard )
@Controller( 'subcategories' )
export class SubcategoriesController {
	constructor( private readonly subcategoriesService: SubcategoriesService ) {}

	@Get()
	async findAll( @Query() filters?: FilterSubcategoriesDto ): Promise<SubcategoryWithRelations[]> {
		return await this.subcategoriesService.findAll( filters );
	}

	@Get( 'export/excel' )
	async exportExcel(
		@Query() filters: FilterSubcategoriesDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.subcategoriesService.exportToExcel( filters );
		res.set({
			'Content-Type'			: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition'	: 'attachment; filename="subcategorias.xlsx"',
			'Content-Length'		: buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( 'export/pdf' )
	async exportPdf(
		@Query() filters: FilterSubcategoriesDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.subcategoriesService.exportToPdf( filters );
		res.set({
			'Content-Type'			: 'application/pdf',
			'Content-Disposition'	: 'attachment; filename="subcategorias.pdf"',
			'Content-Length'		: buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( ':idOrSlug' )
	async findOne( @Param( 'idOrSlug' ) idOrSlug: string ): Promise<SubcategoryWithRelations> {
		return await this.subcategoriesService.findOne( idOrSlug );
	}

	@Post()
	async create( @Body() dto: CreateSubcategoryDto ): Promise<SubcategoryWithRelations> {
		return await this.subcategoriesService.create( dto );
	}

	@Patch( ':id' )
	async update(
		@Param( 'id' ) id: string,
		@Body() dto: UpdateSubcategoryDto,
	): Promise<SubcategoryWithRelations> {
		return await this.subcategoriesService.update( id, dto );
	}

	@Put( ':id/sizes' )
	@ApiOperation({ summary: 'Reemplazar tallas asociadas a una subcategoría' })
	async setSizes(
		@Param( 'id' ) id: string,
		@Body() dto: SetSubcategorySizesDto,
	): Promise<SubcategoryWithRelations> {
		return await this.subcategoriesService.setSizes( id, dto.sizeIds );
	}

	@Delete( ':id' )
	async remove( @Param( 'id' ) id: string ): Promise<Subcategory> {
		return await this.subcategoriesService.remove( id );
	}
}
