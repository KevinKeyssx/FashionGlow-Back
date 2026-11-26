import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { ExportService } from '../common/export/export.service';
import { Brand, Prisma } from '@prisma/client';
import { CreateBrandDto } from './dto/create-brand.dto';
import { UpdateBrandDto } from './dto/update-brand.dto';
import { FilterBrandsDto } from './dto/filter-brands.dto';

export type BrandWithCount = Brand & {
	_count	: {
		products	: number;
	};
};

@Injectable()
export class BrandsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly exportService: ExportService,
	) {}

	private buildWhereClause( filters?: FilterBrandsDto ): Prisma.BrandWhereInput {
		const andConditions: Prisma.BrandWhereInput[] = [];

		if ( filters?.status === 'ALL' ) {
			// No filter on isActive
		} else if ( filters?.status === 'INACTIVE' ) {
			andConditions.push({ isActive: false });
		} else {
			andConditions.push({ isActive: true });
		}

		if ( filters?.query ) {
			const q: string = filters.query.trim();
			andConditions.push({
				OR	: [
					{ name			: { contains: q, mode: 'insensitive' } },
					{ slug			: { contains: q, mode: 'insensitive' } },
					{ description	: { contains: q, mode: 'insensitive' } },
				],
			});
		}

		return andConditions.length > 0 ? { AND: andConditions } : {};
	}

	async findAll( filters?: FilterBrandsDto ): Promise<BrandWithCount[]> {
		const where: Prisma.BrandWhereInput = this.buildWhereClause( filters );

		return await this.prisma.brand.findMany({
			where,
			include	: {
				_count	: {
					select	: {
						products	: true,
					},
				},
			},
			orderBy	: { name: 'asc' },
		});
	}

	async findOne( idOrSlug: string ): Promise<BrandWithCount> {
		const brand: BrandWithCount | null = await this.prisma.brand.findFirst({
			where	: {
				OR	: [
					{ id	: idOrSlug },
					{ slug	: idOrSlug },
				],
			},
			include	: {
				_count	: {
					select	: {
						products	: true,
					},
				},
			},
		});

		if ( !brand ) {
			throw new NotFoundException( `Marca con identificador '${ idOrSlug }' no encontrada` );
		}

		return brand;
	}

	async create( dto: CreateBrandDto ): Promise<BrandWithCount> {
		return await this.prisma.brand.create({
			data	: {
				name		: dto.name,
				slug		: dto.slug,
				description	: dto.description ?? null,
				isActive	: dto.isActive ?? true,
			},
			include	: {
				_count	: {
					select	: {
						products	: true,
					},
				},
			},
		});
	}

	async update( id: string, dto: UpdateBrandDto ): Promise<BrandWithCount> {
		await this.findOne( id );

		return await this.prisma.brand.update({
			where	: { id },
			data	: {
				...dto,
				description	: dto.description !== undefined ? dto.description : undefined,
			},
			include	: {
				_count	: {
					select	: {
						products	: true,
					},
				},
			},
		});
	}

	async remove( id: string ): Promise<Brand> {
		// const brand: BrandWithCount = await this.findOne( id );

		const totalProducts: number = await this.prisma.product.count({
			where	: { brandId: id },
		});

		if ( totalProducts > 0 ) {
			throw new BadRequestException(
				`No se puede eliminar la marca porque contiene ${ totalProducts } producto(s) asociado(s). Reasigna o elimina los productos primero.`,
			);
		}

		return await this.prisma.brand.delete({
			where	: { id },
		});
	}

	async exportToExcel( filters?: FilterBrandsDto ): Promise<Buffer> {
		const brands: BrandWithCount[] = await this.findAll( filters );

		return await this.exportService.generateExcel({
			sheetName	: 'Marcas',
			columns		: [
				{ header: 'ID / Slug', key: 'slug', width: 26 },
				{ header: 'Nombre Marca', key: 'name', width: 30 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Prendas Asociadas', key: 'totalProducts', width: 18 },
				{ header: 'Descripción', key: 'description', width: 40 },
				{ header: 'Fecha Registro', key: 'createdAt', width: 18 },
			],
			data		: brands.map( ( b ) => ({
				slug			: b.slug,
				name			: b.name,
				isActive		: b.isActive ? 'Activo' : 'Inactivo',
				totalProducts	: b._count?.products || 0,
				description		: b.description || '-',
				createdAt		: new Date( b.createdAt ).toLocaleDateString( 'es-CL' ),
			}) ),
		});
	}

	async exportToPdf( filters?: FilterBrandsDto ): Promise<Buffer> {
		const brands: BrandWithCount[] = await this.findAll( filters );

		const totalProds: number = brands.reduce(
			( sum: number, b: BrandWithCount ): number => sum + ( b._count?.products || 0 ),
			0,
		);

		return await this.exportService.generatePdf({
			title	: 'REPORTE DE MARCAS',
			stats	: [
				{ label: 'Total Marcas', value: brands.length },
				{ label: 'Activas', value: brands.filter( ( b ) => b.isActive ).length },
				{ label: 'Inactivas', value: brands.filter( ( b ) => !b.isActive ).length },
				{ label: 'Total Prendas Vinculadas', value: totalProds },
			],
			headers	: [ 'Nombre Marca', 'Slug', 'Estado', 'Prendas', 'Descripción', 'Fecha Registro' ],
			widths	: [ '20%', '18%', '12%', '10%', '25%', '15%' ],
			rows	: brands.map( ( b ) => [
				{ text: b.name, bold: true },
				{ text: b.slug, color: '#475569' },
				{
					text	: b.isActive ? 'Activo' : 'Inactivo',
					color	: b.isActive ? '#16A34A' : '#DC2626',
					bold	: true,
				},
				{ text: ( b._count?.products || 0 ).toString(), alignment: 'center' },
				{ text: b.description || '-', color: '#64748B' },
				{ text: new Date( b.createdAt ).toLocaleDateString( 'es-CL' ) },
			] ),
		});
	}
}
