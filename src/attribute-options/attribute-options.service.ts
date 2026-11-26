import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ExportService } from '../common/export/export.service';
import { AttributeOption, Prisma } from '@prisma/client';
import { CreateAttributeOptionDto } from './dto/create-attribute-option.dto';
import { UpdateAttributeOptionDto } from './dto/update-attribute-option.dto';
import { FilterAttributeOptionsDto } from './dto/filter-attribute-options.dto';

export type AttributeOptionWithRelations = AttributeOption & {
	definition : {
		id           : string;
		name         : string;
		slug         : string;
		isFilterable : boolean;
		isActive     : boolean;
	};
	_count : {
		productAttributes : number;
	};
};

@Injectable()
export class AttributeOptionsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly exportService: ExportService,
	) {}

	private buildWhereClause( filters?: FilterAttributeOptionsDto ): Prisma.AttributeOptionWhereInput {
		const andConditions: Prisma.AttributeOptionWhereInput[] = [];

		if ( filters?.status === 'ALL' ) {
			// Sin filtro de estado
		} else if ( filters?.status === 'INACTIVE' ) {
			andConditions.push({ isActive: false });
		} else {
			andConditions.push({ isActive: true });
		}

		if ( filters?.attributeId && filters.attributeId !== 'ALL' ) {
			andConditions.push({ attributeId: filters.attributeId });
		}

		if ( filters?.query ) {
			const q: string = filters.query.trim();
			andConditions.push({
				OR : [
					{ displayValue: { contains: q, mode: 'insensitive' } },
					{ filterSlug: { contains: q, mode: 'insensitive' } },
					{ definition: { name: { contains: q, mode: 'insensitive' } } },
				],
			});
		}

		return {
			AND : andConditions,
		};
	}

	async findAll( filters?: FilterAttributeOptionsDto ): Promise<AttributeOptionWithRelations[]> {
		const where = this.buildWhereClause( filters );

		return await this.prisma.attributeOption.findMany({
			where,
			include : {
				definition : true,
				_count     : {
					select : {
						productAttributes : true,
					},
				},
			},
			orderBy : { displayValue: 'asc' },
		});
	}

	async findOne( id: string ): Promise<AttributeOptionWithRelations> {
		const option = await this.prisma.attributeOption.findUnique({
			where   : { id },
			include : {
				definition : true,
				_count     : {
					select : {
						productAttributes : true,
					},
				},
			},
		});

		if ( !option ) {
			throw new NotFoundException( `Opción de atributo con ID '${ id }' no encontrada` );
		}

		return option;
	}

	async create( dto: CreateAttributeOptionDto ): Promise<AttributeOptionWithRelations> {
		const definition = await this.prisma.attributeDefinition.findUnique({
			where : { id: dto.attributeId },
		});

		if ( !definition ) {
			throw new NotFoundException( `No existe el atributo padre con ID '${ dto.attributeId }'` );
		}

		return await this.prisma.attributeOption.create({
			data    : {
				attributeId  : dto.attributeId,
				displayValue : dto.displayValue.trim(),
				filterSlug   : dto.filterSlug.trim().toLowerCase(),
				isActive     : dto.isActive !== undefined ? dto.isActive : true,
			},
			include : {
				definition : true,
				_count     : {
					select : {
						productAttributes : true,
					},
				},
			},
		});
	}

	async update( id: string, dto: UpdateAttributeOptionDto ): Promise<AttributeOptionWithRelations> {
		await this.findOne( id );

		if ( dto.attributeId ) {
			const definition = await this.prisma.attributeDefinition.findUnique({
				where : { id: dto.attributeId },
			});
			if ( !definition ) {
				throw new NotFoundException( `No existe el atributo padre con ID '${ dto.attributeId }'` );
			}
		}

		return await this.prisma.attributeOption.update({
			where   : { id },
			data    : {
				attributeId  : dto.attributeId !== undefined ? dto.attributeId : undefined,
				displayValue : dto.displayValue !== undefined ? dto.displayValue.trim() : undefined,
				filterSlug   : dto.filterSlug !== undefined ? dto.filterSlug.trim().toLowerCase() : undefined,
				isActive     : dto.isActive !== undefined ? dto.isActive : undefined,
			},
			include : {
				definition : true,
				_count     : {
					select : {
						productAttributes : true,
					},
				},
			},
		});
	}

	async remove( id: string ): Promise<AttributeOption> {
		const option: AttributeOptionWithRelations = await this.findOne( id );

		if ( option._count.productAttributes > 0 ) {
			throw new BadRequestException(
				`FG-ATTROPT-PROD-004: No se puede eliminar la opción porque está asignada a ${ option._count.productAttributes } producto(s). Desvincúlala de los productos primero.`
			);
		}

		return await this.prisma.attributeOption.delete({
			where : { id },
		});
	}

	async exportToExcel( filters?: FilterAttributeOptionsDto ): Promise<Buffer> {
		const options: AttributeOptionWithRelations[] = await this.findAll( filters );

		return await this.exportService.generateExcel({
			sheetName : 'Opciones de Atributos',
			columns   : [
				{ header: 'ID Opción', key: 'id', width: 28 },
				{ header: 'Valor Mostrado', key: 'displayValue', width: 28 },
				{ header: 'Slug de Filtro', key: 'filterSlug', width: 24 },
				{ header: 'Atributo Padre', key: 'attributeName', width: 24 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Prendas Asignadas', key: 'productsCount', width: 18 },
				{ header: 'Fecha Creación', key: 'createdAt', width: 18 },
			],
			data      : options.map( ( opt: AttributeOptionWithRelations ) => ({
				id            : opt.id,
				displayValue  : opt.displayValue,
				filterSlug    : opt.filterSlug,
				attributeName : opt.definition?.name || '-',
				isActive      : opt.isActive ? 'Activo' : 'Inactivo',
				productsCount : opt._count?.productAttributes || 0,
				createdAt     : new Date( opt.createdAt ).toLocaleDateString( 'es-CL' ),
			}) ),
		});
	}

	async exportToPdf( filters?: FilterAttributeOptionsDto ): Promise<Buffer> {
		const options: AttributeOptionWithRelations[] = await this.findAll( filters );

		const rows: any[][] = options.map( ( opt: AttributeOptionWithRelations ) => [
			{ text: opt.displayValue, fontSize: 8 },
			{ text: opt.filterSlug, fontSize: 8 },
			{ text: opt.definition?.name || '-', fontSize: 8 },
			{ text: opt.isActive ? 'Activo' : 'Inactivo', fontSize: 8, alignment: 'center' },
			{ text: ( opt._count?.productAttributes || 0 ).toString(), fontSize: 8, alignment: 'center' },
			{ text: new Date( opt.createdAt ).toLocaleDateString( 'es-CL' ), fontSize: 8, alignment: 'center' },
		] );

		return await this.exportService.generatePdf({
			title   : 'Fashion Glow - Catálogo de Opciones de Atributos',
			headers : [ 'Valor Mostrado', 'Slug Filtro', 'Atributo Padre', 'Estado', 'Prendas', 'Fecha Registro' ],
			widths  : [ 140, 120, 140, 60, 60, 80 ],
			rows,
		});
	}
}
