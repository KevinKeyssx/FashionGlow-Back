import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ExportService } from '../common/export/export.service';
import { AttributeDefinition, AttributeOption, Prisma, User } from '@prisma/client';
import { CreateAttributeDefinitionDto } from './dto/create-attribute-definition.dto';
import { UpdateAttributeDefinitionDto } from './dto/update-attribute-definition.dto';
import { FilterAttributeDefinitionsDto } from './dto/filter-attribute-definitions.dto';

export type AttributeOptionWithCount = AttributeOption & {
	_count : {
		productAttributes : number;
	};
};

export type AttributeDefinitionWithOptions = AttributeDefinition & {
	options : AttributeOptionWithCount[];
	_count  : {
		options : number;
	};
};

@Injectable()
export class AttributeDefinitionsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly exportService: ExportService,
	) {}

	private buildWhereClause( filters?: FilterAttributeDefinitionsDto ): Prisma.AttributeDefinitionWhereInput {
		const andConditions: Prisma.AttributeDefinitionWhereInput[] = [];

		if ( filters?.status === 'ALL' ) {
			// Sin filtro de estado
		} else if ( filters?.status === 'INACTIVE' ) {
			andConditions.push({ isActive: false });
		} else {
			andConditions.push({ isActive: true });
		}

		if ( filters?.isFilterable === 'TRUE' ) {
			andConditions.push({ isFilterable: true });
		} else if ( filters?.isFilterable === 'FALSE' ) {
			andConditions.push({ isFilterable: false });
		}

		if ( filters?.query ) {
			const q: string = filters.query.trim();
			andConditions.push({
				OR : [
					{ name: { contains: q, mode: 'insensitive' } },
					{ slug: { contains: q, mode: 'insensitive' } },
					{
						options : {
							some : {
								displayValue : { contains: q, mode: 'insensitive' },
							},
						},
					},
				],
			});
		}

		return {
			AND : andConditions,
		};
	}

	async findAll( filters?: FilterAttributeDefinitionsDto ): Promise<AttributeDefinitionWithOptions[]> {
		const where = this.buildWhereClause( filters );

		return await this.prisma.attributeDefinition.findMany({
			where,
			include : {
				options : {
					include : {
						_count : {
							select : { productAttributes: true },
						},
					},
					orderBy : { displayValue: 'asc' },
				},
				_count  : {
					select : { options: true },
				},
			},
			orderBy : { name: 'asc' },
		});
	}

	async findOne( idOrSlug: string ): Promise<AttributeDefinitionWithOptions> {
		const definition = await this.prisma.attributeDefinition.findFirst({
			where   : {
				OR : [
					{ id: idOrSlug },
					{ slug: idOrSlug },
				],
			},
			include : {
				options : {
					include : {
						_count : {
							select : { productAttributes: true },
						},
					},
					orderBy : { displayValue: 'asc' },
				},
				_count  : {
					select : { options: true },
				},
			},
		});

		if ( !definition ) {
			throw new NotFoundException( `Atributo con identificador '${ idOrSlug }' no encontrado` );
		}

		return definition;
	}

	async create( dto: CreateAttributeDefinitionDto ): Promise<AttributeDefinition> {
		return await this.prisma.attributeDefinition.create({
			data : {
				name         : dto.name.trim(),
				slug         : dto.slug.trim().toLowerCase(),
				isFilterable : dto.isFilterable !== undefined ? dto.isFilterable : true,
				isActive     : dto.isActive !== undefined ? dto.isActive : true,
			},
		});
	}

	async update( id: string, dto: UpdateAttributeDefinitionDto ): Promise<AttributeDefinition> {
		await this.findOne( id );

		return await this.prisma.attributeDefinition.update({
			where : { id },
			data  : {
				name         : dto.name !== undefined ? dto.name.trim() : undefined,
				slug         : dto.slug !== undefined ? dto.slug.trim().toLowerCase() : undefined,
				isFilterable : dto.isFilterable !== undefined ? dto.isFilterable : undefined,
				isActive     : dto.isActive !== undefined ? dto.isActive : undefined,
			},
		});
	}

	async remove( id: string, requesterId?: string ): Promise<AttributeDefinition> {
		const definition: AttributeDefinitionWithOptions = await this.findOne( id );

		const totalProducts: number = definition.options.reduce(
			( sum: number, opt: AttributeOptionWithCount ): number => sum + ( opt._count?.productAttributes || 0 ),
			0
		);

		if ( totalProducts > 0 ) {
			throw new BadRequestException(
				`FG-ATTR-PROD-004: No se puede eliminar el atributo porque tiene ${ totalProducts } producto(s) asociado(s). Reasigna o elimina los productos primero.`
			);
		}

		if ( definition.options.length > 0 ) {
			let isSuperAdmin: boolean = false;
			if ( requesterId ) {
				const requester: User | null = await this.prisma.user.findUnique({
					where : { id: requesterId },
				});
				if ( requester && requester.role === 'SUPER_ADMIN' ) {
					isSuperAdmin = true;
				}
			}

			if ( !isSuperAdmin ) {
				throw new ForbiddenException(
					`FG-ATTR-ADMIN-004: Este atributo contiene ${ definition.options.length } opción(es). Solo un SUPER_ADMIN puede forzar la eliminación en cascada.`
				);
			}
		}

		return await this.prisma.attributeDefinition.delete({
			where : { id },
		});
	}

	async exportToExcel( filters?: FilterAttributeDefinitionsDto ): Promise<Buffer> {
		const definitions: AttributeDefinitionWithOptions[] = await this.findAll( filters );

		return await this.exportService.generateExcel({
			sheetName : 'Atributos',
			columns   : [
				{ header: 'ID / Slug', key: 'slug', width: 26 },
				{ header: 'Nombre del Atributo', key: 'name', width: 30 },
				{ header: 'Filtrable', key: 'isFilterable', width: 14 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Opciones', key: 'optionsCount', width: 14 },
				{ header: 'Prendas Totales', key: 'totalProducts', width: 18 },
				{ header: 'Valores Registrados', key: 'optionsList', width: 45 },
				{ header: 'Fecha Creación', key: 'createdAt', width: 18 },
			],
			data      : definitions.map( ( def: AttributeDefinitionWithOptions ) => {
				const optionNames: string = def.options.map( ( o: AttributeOptionWithCount ): string => o.displayValue ).join( ', ' ) || '-';
				const totalProds: number = def.options.reduce(
					( sum: number, o: AttributeOptionWithCount ): number => sum + ( o._count?.productAttributes || 0 ),
					0,
				);

				return {
					slug          : def.slug,
					name          : def.name,
					isFilterable  : def.isFilterable ? 'Sí' : 'No',
					isActive      : def.isActive ? 'Activo' : 'Inactivo',
					optionsCount  : def.options.length,
					totalProducts : totalProds,
					optionsList   : optionNames,
					createdAt     : new Date( def.createdAt ).toLocaleDateString( 'es-CL' ),
				};
			}),
		});
	}

	async exportToPdf( filters?: FilterAttributeDefinitionsDto ): Promise<Buffer> {
		const definitions: AttributeDefinitionWithOptions[] = await this.findAll( filters );

		const rows: any[][] = definitions.map( ( def: AttributeDefinitionWithOptions ) => {
			const optionNames: string = def.options.map( ( o: AttributeOptionWithCount ): string => o.displayValue ).join( ', ' ) || '-';
			const totalProds: number = def.options.reduce(
				( sum: number, o: AttributeOptionWithCount ): number => sum + ( o._count?.productAttributes || 0 ),
				0,
			);

			return [
				{ text: def.name, fontSize: 8 },
				{ text: def.slug, fontSize: 8 },
				{ text: def.isFilterable ? 'Sí' : 'No', fontSize: 8, alignment: 'center' },
				{ text: def.isActive ? 'Activo' : 'Inactivo', fontSize: 8, alignment: 'center' },
				{ text: def.options.length.toString(), fontSize: 8, alignment: 'center' },
				{ text: totalProds.toString(), fontSize: 8, alignment: 'center' },
				{ text: optionNames, fontSize: 8 },
				{ text: new Date( def.createdAt ).toLocaleDateString( 'es-CL' ), fontSize: 8, alignment: 'center' },
			];
		});

		return await this.exportService.generatePdf({
			title   : 'Fashion Glow - Catálogo de Definiciones de Atributos',
			headers : [ 'Nombre Atributo', 'Slug', 'Filtrable', 'Estado', 'Opciones', 'Prendas', 'Valores Registrados', 'Fecha Registro' ],
			widths  : [ 110, 90, 50, 50, 45, 45, '*', 70 ],
			rows,
		});
	}
}
