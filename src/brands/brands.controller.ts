import type { Response } from 'express';

import { Controller, Get, Post, Patch, Delete, Param, Query, Body, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiHeader } from '@nestjs/swagger';

import { Brand } from '@prisma/client';

import { XSecretGuard } from '../auth/guards/x-secret.guard';
import { BrandsService, BrandWithCount } from './brands.service';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { FilterBrandsDto } from './dto/filter-brands.dto';


@ApiTags( 'Brands' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name		: 'x-secret',
	description	: 'Clave secreta x-secret requerida para autorización',
	required	: true,
})
@UseGuards( XSecretGuard )
@Controller( 'brands' )
export class BrandsController {
	constructor( private readonly brandsService: BrandsService ) {}

	@Get()
	async findAll( @Query() filters?: FilterBrandsDto ): Promise<BrandWithCount[]> {
		return await this.brandsService.findAll( filters );
	}

	@Get( 'export/excel' )
	async exportExcel(
		@Query() filters: FilterBrandsDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.brandsService.exportToExcel( filters );
		res.set({
			'Content-Type'        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition' : 'attachment; filename="marcas.xlsx"',
			'Content-Length'      : buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( 'export/pdf' )
	async exportPdf(
		@Query() filters: FilterBrandsDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.brandsService.exportToPdf( filters );
		res.set({
			'Content-Type'        : 'application/pdf',
			'Content-Disposition' : 'attachment; filename="marcas.pdf"',
			'Content-Length'      : buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( ':idOrSlug' )
	async findOne( @Param( 'idOrSlug' ) idOrSlug: string ): Promise<BrandWithCount> {
		return await this.brandsService.findOne( idOrSlug );
	}

	@Post( 'create' )
	async create( @Body() dto: CreateBrandDto ): Promise<BrandWithCount> {
		return await this.brandsService.create( dto );
	}

	@Post()
	async createDirect( @Body() dto: CreateBrandDto ): Promise<BrandWithCount> {
		return await this.brandsService.create( dto );
	}

	@Patch( ':id' )
	async update(
		@Param( 'id' ) id: string,
		@Body() dto: UpdateBrandDto,
	): Promise<BrandWithCount> {
		return await this.brandsService.update( id, dto );
	}

	@Delete( ':id' )
	async remove( @Param( 'id' ) id: string ): Promise<Brand> {
		return await this.brandsService.remove( id );
	}
}
