import type { Response } from 'express';

import { Controller, Get, Post, Patch, Delete, Param, Query, Body, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiHeader, ApiOperation } from '@nestjs/swagger';

import { Size } from '@prisma/client';

import { XSecretGuard }                     from '../auth/guards/x-secret.guard';
import { SizesService, SizeWithRelations }  from './sizes.service';
import { CreateSizeDto }                    from './dto/create-size.dto';
import { UpdateSizeDto }                    from './dto/update-size.dto';
import { FilterSizesDto }                   from './dto/filter-sizes.dto';

@ApiTags( 'Sizes' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name		: 'x-secret',
	description	: 'Clave secreta x-secret requerida para autorización',
	required	: true,
})
@UseGuards( XSecretGuard )
@Controller( 'sizes' )
export class SizesController {
	constructor( private readonly sizesService: SizesService ) {}

	@Get()
	@ApiOperation({ summary: 'Listar tallas con filtros por subcategoría, estado y búsqueda' })
	async findAll( @Query() filters?: FilterSizesDto ): Promise<SizeWithRelations[]> {
		return await this.sizesService.findAll( filters );
	}

	@Get( 'export/excel' )
	@ApiOperation({ summary: 'Exportar tallas a Excel' })
	async exportExcel(
		@Query() filters: FilterSizesDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.sizesService.exportToExcel( filters );
		res.set({
			'Content-Type'			: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition'	: 'attachment; filename="tallas.xlsx"',
			'Content-Length'		: buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( 'export/pdf' )
	@ApiOperation({ summary: 'Exportar tallas a PDF' })
	async exportPdf(
		@Query() filters: FilterSizesDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.sizesService.exportToPdf( filters );
		res.set({
			'Content-Type'			: 'application/pdf',
			'Content-Disposition'	: 'attachment; filename="tallas.pdf"',
			'Content-Length'		: buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( ':id' )
	@ApiOperation({ summary: 'Obtener una talla por ID' })
	async findOne( @Param( 'id' ) id: string ): Promise<SizeWithRelations> {
		return await this.sizesService.findOne( id );
	}

	@Post( 'create' )
	@ApiOperation({ summary: 'Crear una nueva talla' })
	async create( @Body() dto: CreateSizeDto ): Promise<SizeWithRelations> {
		return await this.sizesService.create( dto );
	}

	@Post()
	@ApiOperation({ summary: 'Crear una nueva talla' })
	async createDirect( @Body() dto: CreateSizeDto ): Promise<SizeWithRelations> {
		return await this.sizesService.create( dto );
	}

	@Patch( ':id' )
	@ApiOperation({ summary: 'Actualizar una talla por ID' })
	async update(
		@Param( 'id' ) id: string,
		@Body() dto: UpdateSizeDto,
	): Promise<SizeWithRelations> {
		return await this.sizesService.update( id, dto );
	}

	@Delete( ':id' )
	@ApiOperation({ summary: 'Eliminar una talla por ID' })
	async remove( @Param( 'id' ) id: string ): Promise<Size> {
		return await this.sizesService.remove( id );
	}
}
