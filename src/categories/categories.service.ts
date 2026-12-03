import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

import { Category, Subcategory, Prisma } from '@prisma/client';

import { PrismaService }        from '../prisma/prisma.service';
import { ExportService }        from '../common/export/export.service';
import { CreateCategoryDto }    from './dto/create-category.dto';
import { UpdateCategoryDto }    from './dto/update-category.dto';
import { FilterCategoriesDto }  from './dto/filter-categories.dto';


export type SubcategoryWithCount = Subcategory & {
	_count	: {
		products	: number;
	};
};


export type CategoryWithSubcategories = Category & {
	subcategories	: SubcategoryWithCount[];
	_count			: {
		subcategories	: number;
	};
};


@Injectable()
export class CategoriesService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly exportService: ExportService,
	) {}

	private buildWhereClause( filters?: FilterCategoriesDto ): Prisma.CategoryWhereInput {
		const andConditions: Prisma.CategoryWhereInput[] = [];

        if ( filters?.status !== 'ALL' ) {
            andConditions.push({ isActive: filters?.status !== 'INACTIVE' });
        }

        if ( filters?.hasSubcategories === 'WITH' || filters?.hasSubcategories === 'WITHOUT' ) {
            andConditions.push({
                subcategories:
                filters.hasSubcategories === 'WITH'
                    ? { some: {} }
                    : { none: {} },
            });
        }

        if ( filters?.query ) {
			const q: string = filters.query.trim();
			andConditions.push({
				OR	: [
					{ name: { contains: q, mode: 'insensitive' } },
					{ slug: { contains: q, mode: 'insensitive' } },
					{
						subcategories	: {
							some	: {
								name	: { contains: q, mode: 'insensitive' },
							},
						},
					},
				],
			});
		}

		return {
			AND	: andConditions,
		};
	}

	async findAll( filters?: FilterCategoriesDto ): Promise<CategoryWithSubcategories[]> {
		const where = this.buildWhereClause( filters );

		return await this.prisma.category.findMany({
			where,
			include	: {
				subcategories	: {
					include	: {
						_count	: {
							select	: { products: true },
						},
					},
					orderBy	: [
						{ sortOrder	: { sort: 'asc', nulls: 'last' } },
						{ name		: 'asc' },
					],
				},
				_count			: {
					select	: { subcategories: true },
				},
			},
			orderBy	: { name: 'asc' },
		});
	}

	async findOne( idOrSlug: string ): Promise<CategoryWithSubcategories> {
		const category = await this.prisma.category.findFirst({
			where	: {
				OR	: [
					{ id: idOrSlug },
					{ slug: idOrSlug },
				],
			},
			include	: {
				subcategories	: {
					include	: {
						_count	: {
							select	: { products: true },
						},
					},
					orderBy	: [
						{ sortOrder	: { sort: 'asc', nulls: 'last' } },
						{ name		: 'asc' },
					],
				},
				_count			: {
					select	: { subcategories: true },
				},
			},
		});

		if ( !category ) {
			throw new NotFoundException( `Categoría con identificador '${ idOrSlug }' no encontrada` );
		}

		return category;
	}

	async create( dto: CreateCategoryDto ): Promise<Category> {
		return await this.prisma.category.create({
			data	: dto,
		});
	}

	async update( id: string, dto: UpdateCategoryDto ): Promise<Category> {
		await this.findOne( id );
		return await this.prisma.category.update({
			where	: { id },
			data	: dto,
		});
	}

	async remove( id: string ): Promise<Category> {
		await this.findOne( id );

		const totalProducts: number = await this.prisma.product.count({
			where	: {
				subcategory	: {
					categoryId	: id,
				},
			},
		});

		if ( totalProducts > 0 ) {
			throw new BadRequestException(
				`No se puede eliminar la categoría porque contiene ${ totalProducts } producto(s) asociado(s). Reasigna o elimina los productos primero.`,
			);
		}

		return await this.prisma.category.delete({
			where	: { id },
		});
	}

	async exportToExcel( filters?: FilterCategoriesDto ): Promise<Buffer> {
		const categories: CategoryWithSubcategories[] = await this.findAll( filters );

		return await this.exportService.generateExcel({
			sheetName	: 'Categorías',
			columns		: [
				{ header: 'ID / Slug', key: 'slug', width: 28 },
				{ header: 'Nombre Categoría', key: 'name', width: 32 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Subcategorías', key: 'subcategoriesCount', width: 18 },
				{ header: 'Prendas Totales', key: 'totalProducts', width: 18 },
				{ header: 'Listado Subcategorías', key: 'subcategoriesList', width: 36 },
				{ header: 'Fecha Creación', key: 'createdAt', width: 18 },
			],
			data		: categories.map( ( cat: CategoryWithSubcategories ) => {
				const subNames: string = cat.subcategories.map( ( s: SubcategoryWithCount ): string => s.name ).join( ', ' ) || '-';
				const totalProds: number = cat.subcategories.reduce(
					( sum: number, s: SubcategoryWithCount ): number => sum + ( s._count?.products || 0 ),
					0,
				);

				return {
					slug				: cat.slug,
					name				: cat.name,
					isActive			: cat.isActive ? 'Activo' : 'Inactivo',
					subcategoriesCount	: cat.subcategories.length,
					totalProducts		: totalProds,
					subcategoriesList	: subNames,
					createdAt			: new Date( cat.createdAt ).toLocaleDateString( 'es-CL' ),
				};
			}),
		});
	}

	async exportToPdf( filters?: FilterCategoriesDto ): Promise<Buffer> {
		const categories: CategoryWithSubcategories[] = await this.findAll( filters );

		const rows: any[][] = categories.map( ( cat: CategoryWithSubcategories ) => {
			const subNames: string = cat.subcategories.map( ( s: SubcategoryWithCount ): string => s.name ).join( ', ' ) || '-';
			const totalProds: number = cat.subcategories.reduce(
				( sum: number, s: SubcategoryWithCount ): number => sum + ( s._count?.products || 0 ),
				0,
			);

			return [
				{ text: cat.name, fontSize: 8 },
				{ text: cat.slug, fontSize: 8 },
				{ text: cat.isActive ? 'Activo' : 'Inactivo', fontSize: 8, alignment: 'center' },
				{ text: cat.subcategories.length.toString(), fontSize: 8, alignment: 'center' },
				{ text: totalProds.toString(), fontSize: 8, alignment: 'center' },
				{ text: subNames, fontSize: 8 },
				{ text: new Date( cat.createdAt ).toLocaleDateString( 'es-CL' ), fontSize: 8, alignment: 'center' },
			];
		});

		return await this.exportService.generatePdf({
			title	: 'Fashion Glow - Catálogo de Categorías y Subcategorías',
			headers	: [ 'Nombre Categoría', 'Slug', 'Estado', 'Subcats', 'Prendas', 'Subcategorías Hojas', 'Fecha Registro' ],
			widths	: [ 120, 100, 50, 45, 45, '*', 70 ],
			rows,
		});
	}
}
