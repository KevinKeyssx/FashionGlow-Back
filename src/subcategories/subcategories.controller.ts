import { Controller, Get, Post, Patch, Delete, Param, Query, Body, Res } from '@nestjs/common';
import type { Response } from 'express';
import { SubcategoriesService, SubcategoryWithRelations } from './subcategories.service';
import { CreateSubcategoryDto } from './dto/create-subcategory.dto';
import { UpdateSubcategoryDto } from './dto/update-subcategory.dto';
import { FilterSubcategoriesDto } from './dto/filter-subcategories.dto';
import { Subcategory } from '@prisma/client';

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
			'Content-Type'        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition' : 'attachment; filename="subcategorias.xlsx"',
			'Content-Length'      : buffer.length.toString(),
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
			'Content-Type'        : 'application/pdf',
			'Content-Disposition' : 'attachment; filename="subcategorias.pdf"',
			'Content-Length'      : buffer.length.toString(),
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

	@Delete( ':id' )
	async remove( @Param( 'id' ) id: string ): Promise<Subcategory> {
		return await this.subcategoriesService.remove( id );
	}
}
