import { Controller, Get, Post, Patch, Delete, Param, Query, Body, Res, UseGuards } from '@nestjs/common';
import { ApiTags, ApiSecurity, ApiHeader } from '@nestjs/swagger';
import type { Response } from 'express';
import { XSecretGuard } from '../auth/guards/x-secret.guard';
import { AttributeOptionsService, AttributeOptionWithRelations } from './attribute-options.service';
import { CreateAttributeOptionDto } from './dto/create-attribute-option.dto';
import { UpdateAttributeOptionDto } from './dto/update-attribute-option.dto';
import { FilterAttributeOptionsDto } from './dto/filter-attribute-options.dto';
import { AttributeOption } from '@prisma/client';

@ApiTags( 'Attribute Options' )
@ApiSecurity( 'x-secret' )
@ApiHeader({
	name		: 'x-secret',
	description	: 'Clave secreta x-secret requerida para autorización',
	required	: true,
})
@UseGuards( XSecretGuard )
@Controller( 'attribute-options' )
export class AttributeOptionsController {
	constructor( private readonly attributeOptionsService: AttributeOptionsService ) {}

	@Get()
	async findAll( @Query() filters?: FilterAttributeOptionsDto ): Promise<AttributeOptionWithRelations[]> {
		return await this.attributeOptionsService.findAll( filters );
	}

	@Get( 'export/excel' )
	async exportExcel(
		@Query() filters: FilterAttributeOptionsDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.attributeOptionsService.exportToExcel( filters );
		res.set({
			'Content-Type'        : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
			'Content-Disposition' : 'attachment; filename="opciones-atributos.xlsx"',
			'Content-Length'      : buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( 'export/pdf' )
	async exportPdf(
		@Query() filters: FilterAttributeOptionsDto,
		@Res() res: Response,
	): Promise<void> {
		const buffer: Buffer = await this.attributeOptionsService.exportToPdf( filters );
		res.set({
			'Content-Type'        : 'application/pdf',
			'Content-Disposition' : 'attachment; filename="opciones-atributos.pdf"',
			'Content-Length'      : buffer.length.toString(),
		});
		res.end( buffer );
	}

	@Get( ':id' )
	async findOne( @Param( 'id' ) id: string ): Promise<AttributeOptionWithRelations> {
		return await this.attributeOptionsService.findOne( id );
	}

	@Post( 'create' )
	async create( @Body() dto: CreateAttributeOptionDto ): Promise<AttributeOptionWithRelations> {
		return await this.attributeOptionsService.create( dto );
	}

	@Post()
	async createDirect( @Body() dto: CreateAttributeOptionDto ): Promise<AttributeOptionWithRelations> {
		return await this.attributeOptionsService.create( dto );
	}

	@Patch( ':id' )
	async update(
		@Param( 'id' ) id: string,
		@Body() dto: UpdateAttributeOptionDto,
	): Promise<AttributeOptionWithRelations> {
		return await this.attributeOptionsService.update( id, dto );
	}

	@Delete( ':id' )
	async remove( @Param( 'id' ) id: string ): Promise<AttributeOption> {
		return await this.attributeOptionsService.remove( id );
	}
}
