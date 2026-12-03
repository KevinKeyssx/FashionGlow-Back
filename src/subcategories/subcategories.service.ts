import {
	Injectable,
	NotFoundException,
	BadRequestException,
} from '@nestjs/common';
import { Subcategory, Prisma } from '@prisma/client';

import { PrismaService }            from '../prisma/prisma.service';
import { ExportService }            from '../common/export/export.service';
import { CreateSubcategoryDto }     from './dto/create-subcategory.dto';
import { UpdateSubcategoryDto }     from './dto/update-subcategory.dto';
import { FilterSubcategoriesDto }   from './dto/filter-subcategories.dto';

export interface SubcategorySizeSummary {
	size	: {
		id			: string;
		name		: string;
		sortOrder	: number;
		isActive	: boolean;
	};
}

export type SubcategoryWithRelations = Subcategory & {
	category	: {
		id			: string;
		name		: string;
		slug		: string;
		isActive	: boolean;
	};
	sizes		: SubcategorySizeSummary[];
	_count		: {
		products	: number;
		sizes		: number;
	};
};

const SUBCATEGORY_INCLUDE = {
	category	: {
		select	: {
			id			: true,
			name		: true,
			slug		: true,
			isActive	: true,
		},
	},
	sizes		: {
		select	: {
			size	: {
				select	: {
					id			: true,
					name		: true,
					sortOrder	: true,
					isActive	: true,
				},
			},
		},
		orderBy	: {
			size	: {
				sortOrder	: 'asc',
			},
		},
	},
	_count		: {
		select	: {
			products	: true,
			sizes		: true,
		},
	},
} satisfies Prisma.SubcategoryInclude;

const SUBCATEGORY_ORDER_BY: Prisma.SubcategoryOrderByWithRelationInput[] = [
	{ sortOrder	: { sort: 'asc', nulls: 'last' } },
	{ name		: 'asc' },
];

@Injectable()
export class SubcategoriesService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly exportService: ExportService,
	) {}

	private buildWhereClause( filters?: FilterSubcategoriesDto ): Prisma.SubcategoryWhereInput {
		const andConditions: Prisma.SubcategoryWhereInput[] = [];

		if ( filters?.status === 'ALL' ) {
			// No filter on isActive
		} else if ( filters?.status === 'INACTIVE' ) {
			andConditions.push({ isActive: false });
		} else {
			andConditions.push({ isActive: true });
		}

		if ( filters?.categoryId ) {
			andConditions.push({ categoryId: filters.categoryId });
		}

		if ( filters?.query ) {
			const q: string = filters.query.trim();
			andConditions.push({
				OR	: [
					{ name: { contains: q, mode: 'insensitive' } },
					{ slug: { contains: q, mode: 'insensitive' } },
					{ category: { name: { contains: q, mode: 'insensitive' } } },
				],
			});
		}

		return andConditions.length > 0 ? { AND: andConditions } : {};
	}

	async #validateCategoryExists( categoryId: string ): Promise<void> {
		const category = await this.prisma.category.findUnique({
			where	: { id: categoryId },
			select	: { id: true },
		});

		if ( !category ) {
			throw new NotFoundException( `Categoría '${ categoryId }' no encontrada` );
		}
	}

	async #validateActiveSizeIds( sizeIds: string[] ): Promise<string[]> {
		const uniqueIds: string[] = Array.from( new Set( sizeIds ) );

		if ( uniqueIds.length === 0 ) {
			return [];
		}

		const validSizes = await this.prisma.size.findMany({
			where	: {
				id			: { in: uniqueIds },
				isActive	: true,
			},
			select	: { id: true },
		});

		const validSet: Set<string> = new Set( validSizes.map( ( s ): string => s.id ) );
		const invalidIds: string[] = uniqueIds.filter( ( sizeId: string ): boolean => !validSet.has( sizeId ) );

		if ( invalidIds.length > 0 ) {
			throw new BadRequestException(
				`Talla(s) inválida(s) o inactiva(s): ${ invalidIds.join( ', ' ) }`,
			);
		}

		return uniqueIds;
	}

	async #replaceSubcategorySizes(
		subcategoryId: string,
		uniqueSizeIds: string[],
		tx: Prisma.TransactionClient,
	): Promise<void> {
		await tx.subcategorySize.deleteMany({
			where	: { subcategoryId },
		});

		if ( uniqueSizeIds.length > 0 ) {
			await tx.subcategorySize.createMany({
				data	: uniqueSizeIds.map( ( sizeId: string ) => ({
					subcategoryId,
					sizeId,
				}) ),
			});
		}
	}

	async findAll( filters?: FilterSubcategoriesDto ): Promise<SubcategoryWithRelations[]> {
		const where: Prisma.SubcategoryWhereInput = this.buildWhereClause( filters );

		return await this.prisma.subcategory.findMany({
			where,
			include	: SUBCATEGORY_INCLUDE,
			orderBy	: SUBCATEGORY_ORDER_BY,
		}) as SubcategoryWithRelations[];
	}

	async findOne( idOrSlug: string ): Promise<SubcategoryWithRelations> {
		const subcategory: SubcategoryWithRelations | null = await this.prisma.subcategory.findFirst({
			where	: {
				OR	: [
					{ id	: idOrSlug },
					{ slug	: idOrSlug },
				],
			},
			include	: SUBCATEGORY_INCLUDE,
		}) as SubcategoryWithRelations | null;

		if ( !subcategory ) {
			throw new NotFoundException( `Subcategoría con identificador '${ idOrSlug }' no encontrada` );
		}

		return subcategory;
	}

	async create( dto: CreateSubcategoryDto ): Promise<SubcategoryWithRelations> {
		await this.#validateCategoryExists( dto.categoryId );

		const uniqueSizeIds: string[] = dto.sizeIds !== undefined
			? await this.#validateActiveSizeIds( dto.sizeIds )
			: [];

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<SubcategoryWithRelations> => {
			const created = await tx.subcategory.create({
				data	: {
					name		: dto.name,
					slug		: dto.slug,
					categoryId	: dto.categoryId,
					sortOrder	: dto.sortOrder ?? null,
					isActive	: dto.isActive ?? true,
				},
			});

			if ( uniqueSizeIds.length > 0 ) {
				await tx.subcategorySize.createMany({
					data	: uniqueSizeIds.map( ( sizeId: string ) => ({
						subcategoryId	: created.id,
						sizeId,
					}) ),
				});
			}

			return await tx.subcategory.findUniqueOrThrow({
				where	: { id: created.id },
				include	: SUBCATEGORY_INCLUDE,
			});
		});
	}

	async update( id: string, dto: UpdateSubcategoryDto ): Promise<SubcategoryWithRelations> {
		await this.findOne( id );

		if ( dto.categoryId !== undefined ) {
			await this.#validateCategoryExists( dto.categoryId );
		}

		const { sizeIds, ...subcategoryData } = dto;
		const validatedSizeIds: string[] | undefined = sizeIds !== undefined
			? await this.#validateActiveSizeIds( sizeIds )
			: undefined;

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<SubcategoryWithRelations> => {
			await tx.subcategory.update({
				where	: { id },
				data	: subcategoryData,
			});

			if ( validatedSizeIds !== undefined ) {
				await this.#replaceSubcategorySizes( id, validatedSizeIds, tx );
			}

			return await tx.subcategory.findUniqueOrThrow({
				where	: { id },
				include	: SUBCATEGORY_INCLUDE,
			});
		});
	}

	async setSizes( id: string, sizeIds: string[] ): Promise<SubcategoryWithRelations> {
		await this.findOne( id );
		const validatedSizeIds: string[] = await this.#validateActiveSizeIds( sizeIds );

		return await this.prisma.$transaction( async ( tx: Prisma.TransactionClient ): Promise<SubcategoryWithRelations> => {
			await this.#replaceSubcategorySizes( id, validatedSizeIds, tx );

			return await tx.subcategory.findUniqueOrThrow({
				where	: { id },
				include	: SUBCATEGORY_INCLUDE,
			});
		});
	}

	async remove( id: string ): Promise<Subcategory> {
		await this.findOne( id );

		const totalProducts: number = await this.prisma.product.count({
			where	: { subcategoryId: id },
		});

		if ( totalProducts > 0 ) {
			throw new BadRequestException(
				`No se puede eliminar la subcategoría porque contiene ${ totalProducts } producto(s) asociado(s). Reasigna o elimina los productos primero.`,
			);
		}

		return await this.prisma.subcategory.delete({
			where	: { id },
		});
	}

	#formatSizeNames( subcategory: SubcategoryWithRelations ): string {
		const names: string[] = subcategory.sizes.map(
			( item: SubcategorySizeSummary ): string => item.size.name,
		);

		return names.length > 0 ? names.join( ', ' ) : 'Único / Estándar';
	}

	async exportToExcel( filters?: FilterSubcategoriesDto ): Promise<Buffer> {
		const subcategories: SubcategoryWithRelations[] = await this.findAll( filters );

		return await this.exportService.generateExcel({
			sheetName	: 'Subcategorías',
			columns		: [
				{ header: 'Orden', key: 'sortOrder', width: 10 },
				{ header: 'ID / Slug', key: 'slug', width: 24 },
				{ header: 'Nombre Subcategoría', key: 'name', width: 26 },
				{ header: 'Categoría Padre', key: 'categoryName', width: 22 },
				{ header: 'Tallas Permitidas', key: 'sizes', width: 28 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Prendas Asociadas', key: 'totalProducts', width: 18 },
				{ header: 'Fecha Registro', key: 'createdAt', width: 18 },
			],
			data		: subcategories.map( ( s: SubcategoryWithRelations ) => ({
				sortOrder		: s.sortOrder ?? '-',
				slug			: s.slug,
				name			: s.name,
				categoryName	: s.category?.name || '-',
				sizes			: this.#formatSizeNames( s ),
				isActive		: s.isActive ? 'Activo' : 'Inactivo',
				totalProducts	: s._count?.products || 0,
				createdAt		: new Date( s.createdAt ).toLocaleDateString( 'es-CL' ),
			}) ),
		});
	}

	async exportToPdf( filters?: FilterSubcategoriesDto ): Promise<Buffer> {
		const subcategories: SubcategoryWithRelations[] = await this.findAll( filters );

		const totalProds: number = subcategories.reduce(
			( sum: number, s: SubcategoryWithRelations ): number => sum + ( s._count?.products || 0 ),
			0,
		);

		return await this.exportService.generatePdf({
			title	: 'REPORTE DE SUBCATEGORÍAS',
			stats	: [
				{ label: 'Total Subcategorías', value: subcategories.length },
				{ label: 'Activas', value: subcategories.filter( ( s ) => s.isActive ).length },
				{ label: 'Inactivas', value: subcategories.filter( ( s ) => !s.isActive ).length },
				{ label: 'Total Prendas Vinculadas', value: totalProds },
			],
			headers	: [ 'Orden', 'Nombre', 'Categoría', 'Tallas', 'Estado', 'Prendas', 'Registro' ],
			widths	: [ '8%', '20%', '18%', '22%', '10%', '8%', '14%' ],
			rows	: subcategories.map( ( s: SubcategoryWithRelations ) => [
				{ text: s.sortOrder !== null && s.sortOrder !== undefined ? s.sortOrder.toString() : '-', alignment: 'center' },
				{ text: s.name, bold: true },
				{ text: s.category?.name || '-', color: '#0f172a' },
				{ text: this.#formatSizeNames( s ), color: '#475569' },
				{
					text	: s.isActive ? 'Activo' : 'Inactivo',
					color	: s.isActive ? '#16a34a' : '#dc2626',
					bold	: true,
				},
				{ text: ( s._count?.products || 0 ).toString(), alignment: 'center' },
				{ text: new Date( s.createdAt ).toLocaleDateString( 'es-CL' ) },
			] ),
		});
	}
}
