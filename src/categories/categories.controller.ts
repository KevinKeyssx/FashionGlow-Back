import type { Response } from 'express';

import { Controller, Get, Post, Patch, Delete, Param, Query, Body, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiHeader } from '@nestjs/swagger';

import { Category } from '@prisma/client';

import { XSecretGuard } from '../auth/guards/x-secret.guard';
import {
    CategoriesService,
    CategoryWithSubcategories
} from './categories.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { FilterCategoriesDto } from './dto/filter-categories.dto';

@ApiTags( 'Categories' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name		: 'x-secret',
	description	: 'Clave secreta x-secret requerida para autorización',
	required	: true,
})
@UseGuards( XSecretGuard )
@Controller( 'categories' )
export class CategoriesController {
	constructor( private readonly categoriesService: CategoriesService ) {}

	@Get()
	async findAll( @Query() filters?: FilterCategoriesDto ): Promise<CategoryWithSubcategories[]> {
		return await this.categoriesService.findAll( filters );
	}

	@Get( 'export/excel' )
	async exportExcel(
		@Query() filters: FilterCategoriesDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.categoriesService.exportToExcel( filters );
		res.set({
			'Content-Type'        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition' : 'attachment; filename="categorias.xlsx"',
			'Content-Length'      : buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( 'export/pdf' )
	async exportPdf(
		@Query() filters: FilterCategoriesDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.categoriesService.exportToPdf( filters );
		res.set({
			'Content-Type'        : 'application/pdf',
			'Content-Disposition' : 'attachment; filename="categorias.pdf"',
			'Content-Length'      : buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( ':idOrSlug' )
	async findOne( @Param( 'idOrSlug' ) idOrSlug: string ): Promise<CategoryWithSubcategories> {
		return await this.categoriesService.findOne( idOrSlug );
	}

	@Post( 'create' )
	async create( @Body() dto: CreateCategoryDto ): Promise<Category> {
		return await this.categoriesService.create( dto );
	}

	@Post()
	async createDirect( @Body() dto: CreateCategoryDto ): Promise<Category> {
		return await this.categoriesService.create( dto );
	}

	@Patch( ':id' )
	async update(
		@Param( 'id' ) id: string,
		@Body() dto: UpdateCategoryDto,
	): Promise<Category> {
		return await this.categoriesService.update( id, dto );
	}

	@Delete( ':id' )
	async remove( @Param( 'id' ) id: string ): Promise<Category> {
		return await this.categoriesService.remove( id );
	}
}
