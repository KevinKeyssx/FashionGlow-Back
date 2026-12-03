import type { Response } from 'express';

import { Controller, Get, Post, Patch, Delete, Param, Query, Body, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiHeader, ApiOperation } from '@nestjs/swagger';

import { Color } from '@prisma/client';

import { XSecretGuard }                     from '../auth/guards/x-secret.guard';
import { ColorsService, ColorWithCount }    from './colors.service';
import { CreateColorDto }                   from './dto/create-color.dto';
import { UpdateColorDto }                   from './dto/update-color.dto';
import { FilterColorsDto }                  from './dto/filter-colors.dto';

@ApiTags( 'Colors' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name		: 'x-secret',
	description	: 'Clave secreta x-secret requerida para autorización',
	required	: true,
})
@UseGuards( XSecretGuard )
@Controller( 'colors' )
export class ColorsController {
	constructor( private readonly colorsService: ColorsService ) {}

	@Get()
	@ApiOperation({ summary: 'Listar colores con filtros' })
	async findAll( @Query() filters?: FilterColorsDto ): Promise<ColorWithCount[]> {
		return await this.colorsService.findAll( filters );
	}

	@Get( 'export/excel' )
	@ApiOperation({ summary: 'Exportar colores a Excel' })
	async exportExcel(
		@Query() filters: FilterColorsDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.colorsService.exportToExcel( filters );
		res.set({
			'Content-Type'			: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition'	: 'attachment; filename="colores.xlsx"',
			'Content-Length'		: buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( 'export/pdf' )
	@ApiOperation({ summary: 'Exportar colores a PDF' })
	async exportPdf(
		@Query() filters: FilterColorsDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.colorsService.exportToPdf( filters );
		res.set({
			'Content-Type'			: 'application/pdf',
			'Content-Disposition'	: 'attachment; filename="colores.pdf"',
			'Content-Length'		: buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( ':idOrName' )
	@ApiOperation({ summary: 'Obtener un color por ID o nombre' })
	async findOne( @Param( 'idOrName' ) idOrName: string ): Promise<ColorWithCount> {
		return await this.colorsService.findOne( idOrName );
	}

	@Post( 'create' )
	@ApiOperation({ summary: 'Crear un nuevo color' })
	async create( @Body() dto: CreateColorDto ): Promise<ColorWithCount> {
		return await this.colorsService.create( dto );
	}

	@Post()
	@ApiOperation({ summary: 'Crear un nuevo color' })
	async createDirect( @Body() dto: CreateColorDto ): Promise<ColorWithCount> {
		return await this.colorsService.create( dto );
	}

	@Patch( ':id' )
	@ApiOperation({ summary: 'Actualizar un color por ID' })
	async update(
		@Param( 'id' ) id: string,
		@Body() dto: UpdateColorDto,
	): Promise<ColorWithCount> {
		return await this.colorsService.update( id, dto );
	}

	@Delete( ':id' )
	@ApiOperation({ summary: 'Eliminar un color por ID' })
	async remove( @Param( 'id' ) id: string ): Promise<Color> {
		return await this.colorsService.remove( id );
	}
}
