import {
    Injectable,
    NotFoundException,
    BadRequestException
}                               from '@nestjs/common';
import { Subcategory, Prisma }  from '@prisma/client';

import { PrismaService }            from '../prisma/prisma.service';
import { ExportService }            from '../common/export/export.service';
import { CreateSubcategoryDto }     from './dto/create-subcategory.dto';
import { UpdateSubcategoryDto }     from './dto/update-subcategory.dto';
import { FilterSubcategoriesDto }   from './dto/filter-subcategories.dto';


export type SubcategoryWithRelations = Subcategory & {
	category	: {
		id			: string;
		name		: string;
		slug		: string;
		isActive	: boolean;
	};
	_count		: {
		products	: number;
	};
};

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

	async findAll( filters?: FilterSubcategoriesDto ): Promise<SubcategoryWithRelations[]> {
		const where: Prisma.SubcategoryWhereInput = this.buildWhereClause( filters );

		return await this.prisma.subcategory.findMany({
			where,
			include	: {
				category	: {
					select	: {
						id			: true,
						name		: true,
						slug		: true,
						isActive	: true,
					},
				},
				_count		: {
					select	: {
						products	: true,
					},
				},
			},
			orderBy	: { name: 'asc' },
		});
	}

	async findOne( idOrSlug: string ): Promise<SubcategoryWithRelations> {
		const subcategory: SubcategoryWithRelations | null = await this.prisma.subcategory.findFirst({
			where	: {
				OR	: [
					{ id	: idOrSlug },
					{ slug	: idOrSlug },
				],
			},
			include	: {
				category	: {
					select	: {
						id			: true,
						name		: true,
						slug		: true,
						isActive	: true,
					},
				},
				_count		: {
					select	: {
						products	: true,
					},
				},
			},
		});

		if ( !subcategory ) {
			throw new NotFoundException( `Subcategoría con identificador '${ idOrSlug }' no encontrada` );
		}

		return subcategory;
	}

	async create( dto: CreateSubcategoryDto ): Promise<SubcategoryWithRelations> {
		return await this.prisma.subcategory.create({
			data	: {
				name		: dto.name,
				slug		: dto.slug,
				categoryId	: dto.categoryId,
				isActive	: dto.isActive ?? true,
			},
			include	: {
				category	: {
					select	: {
						id			: true,
						name		: true,
						slug		: true,
						isActive	: true,
					},
				},
				_count		: {
					select	: {
						products	: true,
					},
				},
			},
		});
	}

	async update( id: string, dto: UpdateSubcategoryDto ): Promise<SubcategoryWithRelations> {
		await this.findOne( id );

		return await this.prisma.subcategory.update({
			where	: { id },
			data	: dto,
			include	: {
				category	: {
					select	: {
						id			: true,
						name		: true,
						slug		: true,
						isActive	: true,
					},
				},
				_count		: {
					select	: {
						products	: true,
					},
				},
			},
		});
	}

	async remove( id: string ): Promise<Subcategory> {
		const subcategory: SubcategoryWithRelations = await this.findOne( id );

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

	async exportToExcel( filters?: FilterSubcategoriesDto ): Promise<Buffer> {
		const subcategories: SubcategoryWithRelations[] = await this.findAll( filters );

		return await this.exportService.generateExcel({
			sheetName	: 'Subcategorías',
			columns		: [
				{ header: 'ID / Slug', key: 'slug', width: 26 },
				{ header: 'Nombre Subcategoría', key: 'name', width: 28 },
				{ header: 'Categoría Padre', key: 'categoryName', width: 24 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Prendas Asociadas', key: 'totalProducts', width: 18 },
				{ header: 'Fecha Registro', key: 'createdAt', width: 18 },
			],
			data		: subcategories.map( ( s: SubcategoryWithRelations ) => ({
				slug			: s.slug,
				name			: s.name,
				categoryName	: s.category?.name || '-',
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
			headers	: [ 'Nombre Subcategoría', 'Slug', 'Categoría Padre', 'Estado', 'Prendas', 'Fecha Registro' ],
			widths	: [ '22%', '20%', '20%', '12%', '10%', '16%' ],
			rows	: subcategories.map( ( s: SubcategoryWithRelations ) => [
				{ text: s.name, bold: true },
				{ text: s.slug, color: '#475569' },
				{ text: s.category?.name || '-', color: '#0f172a' },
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
