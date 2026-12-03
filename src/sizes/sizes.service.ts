import {
	Injectable,
	NotFoundException,
	BadRequestException,
	ConflictException,
} from '@nestjs/common';
import { Size, Prisma } from '@prisma/client';

import { PrismaService }    from '../prisma/prisma.service';
import { ExportService }    from '../common/export/export.service';
import { CreateSizeDto }    from './dto/create-size.dto';
import { UpdateSizeDto }    from './dto/update-size.dto';
import { FilterSizesDto }   from './dto/filter-sizes.dto';

export interface SizeSubcategorySummary {
	id			: string;
	name		: string;
	slug		: string;
	sortOrder	: number | null;
	isActive	: boolean;
}

export type SizeWithRelations = Size & {
	subcategories	: SizeSubcategorySummary[];
	_count			: {
		variants		: number;
		subcategories	: number;
	};
};

const SIZE_INCLUDE = {
	subcategories	: {
		select	: {
			subcategory	: {
				select	: {
					id			: true,
					name		: true,
					slug		: true,
					sortOrder	: true,
					isActive	: true,
				},
			},
		},
		orderBy	: [
			{ subcategory	: { sortOrder: { sort: 'asc', nulls: 'last' } } },
			{ subcategory	: { name: 'asc' } },
		],
	},
	_count			: {
		select	: {
			variants		: true,
			subcategories	: true,
		},
	},
} satisfies Prisma.SizeInclude;

type RawSizeWithRelations = Prisma.SizeGetPayload<{ include: typeof SIZE_INCLUDE }>;

@Injectable()
export class SizesService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly exportService: ExportService,
	) {}

	#buildWhereClause( filters?: FilterSizesDto ): Prisma.SizeWhereInput {
		const andConditions: Prisma.SizeWhereInput[] = [];

		if ( filters?.status !== 'ALL' ) {
			andConditions.push({ isActive: filters?.status !== 'INACTIVE' });
		}

		if ( filters?.subcategoryId && filters.subcategoryId !== 'ALL' ) {
			andConditions.push({
				subcategories	: {
					some	: { subcategoryId: filters.subcategoryId },
				},
			});
		}

		if ( filters?.subcategorySlug ) {
			andConditions.push({
				subcategories	: {
					some	: {
						subcategory	: {
							slug	: filters.subcategorySlug,
						},
					},
				},
			});
		}

		if ( filters?.query ) {
			const q: string = filters.query.trim();
			andConditions.push({
				OR	: [
					{ name: { contains: q, mode: 'insensitive' } },
					{
						subcategories	: {
							some	: {
								subcategory	: {
									name	: { contains: q, mode: 'insensitive' },
								},
							},
						},
					},
				],
			});
		}

		return andConditions.length > 0 ? { AND: andConditions } : {};
	}

	#mapSizeWithRelations( size: RawSizeWithRelations ): SizeWithRelations {
		return {
			...size,
			subcategories	: size.subcategories.map(
				( item ): SizeSubcategorySummary => item.subcategory,
			),
		};
	}

	async findAll( filters?: FilterSizesDto ): Promise<SizeWithRelations[]> {
		const where: Prisma.SizeWhereInput = this.#buildWhereClause( filters );

		const sizes: RawSizeWithRelations[] = await this.prisma.size.findMany({
			where,
			include	: SIZE_INCLUDE,
			orderBy	: [
				{ sortOrder	: 'asc' },
				{ name		: 'asc' },
			],
		});

		return sizes.map( ( size: RawSizeWithRelations ): SizeWithRelations => this.#mapSizeWithRelations( size ) );
	}

	async findOne( id: string ): Promise<SizeWithRelations> {
		const size: RawSizeWithRelations | null = await this.prisma.size.findUnique({
			where	: { id },
			include	: SIZE_INCLUDE,
		});

		if ( !size ) {
			throw new NotFoundException( `Talla con ID '${ id }' no encontrada` );
		}

		return this.#mapSizeWithRelations( size );
	}

	async create( dto: CreateSizeDto ): Promise<SizeWithRelations> {
		const trimmedName: string = dto.name.trim();
		const duplicate: Size | null = await this.prisma.size.findUnique({
			where	: { name: trimmedName },
		});

		if ( duplicate ) {
			throw new ConflictException( `Ya existe la talla '${ trimmedName }'` );
		}

		const created: RawSizeWithRelations = await this.prisma.size.create({
			data	: {
				name		: trimmedName,
				sortOrder	: dto.sortOrder,
				isActive	: dto.isActive ?? true,
			},
			include	: SIZE_INCLUDE,
		});

		return this.#mapSizeWithRelations( created );
	}

	async update( id: string, dto: UpdateSizeDto ): Promise<SizeWithRelations> {
		await this.findOne( id );

		if ( dto.name !== undefined ) {
			const trimmedName: string = dto.name.trim();
			const duplicate: Size | null = await this.prisma.size.findFirst({
				where	: {
					id		: { not: id },
					name	: trimmedName,
				},
			});

			if ( duplicate ) {
				throw new ConflictException( `Ya existe otra talla con el nombre '${ trimmedName }'` );
			}
		}

		const updated: RawSizeWithRelations = await this.prisma.size.update({
			where	: { id },
			data	: {
				...dto,
				name	: dto.name !== undefined ? dto.name.trim() : undefined,
			},
			include	: SIZE_INCLUDE,
		});

		return this.#mapSizeWithRelations( updated );
	}

	async remove( id: string ): Promise<Size> {
		await this.findOne( id );

		const totalVariants: number = await this.prisma.productVariant.count({
			where	: { sizeId: id },
		});

		if ( totalVariants > 0 ) {
			throw new BadRequestException(
				`No se puede eliminar la talla porque está asignada a ${ totalVariants } variante(s). Reasigna o elimina las variantes primero.`,
			);
		}

		return await this.prisma.size.delete({
			where	: { id },
		});
	}

	#formatSubcategoryNames( size: SizeWithRelations ): string {
		const names: string[] = size.subcategories.map(
			( item: SizeSubcategorySummary ): string => item.name,
		);

		return names.length > 0 ? names.join( ', ' ) : '-';
	}

	async exportToExcel( filters?: FilterSizesDto ): Promise<Buffer> {
		const sizes: SizeWithRelations[] = await this.findAll( filters );

		return await this.exportService.generateExcel({
			sheetName	: 'Tallas',
			columns		: [
				{ header: 'Orden', key: 'sortOrder', width: 10 },
				{ header: 'Talla', key: 'name', width: 18 },
				{ header: 'Subcategorías', key: 'subcategories', width: 34 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Variantes Asociadas', key: 'totalVariants', width: 20 },
				{ header: 'Fecha Registro', key: 'createdAt', width: 18 },
			],
			data		: sizes.map( ( s: SizeWithRelations ) => ({
				sortOrder		: s.sortOrder,
				name			: s.name,
				subcategories	: this.#formatSubcategoryNames( s ),
				isActive		: s.isActive ? 'Activo' : 'Inactivo',
				totalVariants	: s._count?.variants || 0,
				createdAt		: new Date( s.createdAt ).toLocaleDateString( 'es-CL' ),
			}) ),
		});
	}

	async exportToPdf( filters?: FilterSizesDto ): Promise<Buffer> {
		const sizes: SizeWithRelations[] = await this.findAll( filters );

		const totalVariants: number = sizes.reduce(
			( sum: number, s: SizeWithRelations ): number => sum + ( s._count?.variants || 0 ),
			0,
		);

		return await this.exportService.generatePdf({
			title	: 'REPORTE DE TALLAS',
			stats	: [
				{ label: 'Total Tallas', value: sizes.length },
				{ label: 'Activas', value: sizes.filter( ( s ) => s.isActive ).length },
				{ label: 'Inactivas', value: sizes.filter( ( s ) => !s.isActive ).length },
				{ label: 'Total Variantes Vinculadas', value: totalVariants },
			],
			headers	: [ 'Orden', 'Talla', 'Subcategorías', 'Estado', 'Variantes', 'Registro' ],
			widths	: [ '10%', '16%', '34%', '12%', '12%', '16%' ],
			rows	: sizes.map( ( s: SizeWithRelations ) => [
				{ text: s.sortOrder.toString(), alignment: 'center' },
				{ text: s.name, bold: true },
				{ text: this.#formatSubcategoryNames( s ), color: '#475569' },
				{
					text	: s.isActive ? 'Activo' : 'Inactivo',
					color	: s.isActive ? '#16A34A' : '#DC2626',
					bold	: true,
				},
				{ text: ( s._count?.variants || 0 ).toString(), alignment: 'center' },
				{ text: new Date( s.createdAt ).toLocaleDateString( 'es-CL' ) },
			] ),
		});
	}
}
