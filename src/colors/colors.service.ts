import {
	Injectable,
	NotFoundException,
	BadRequestException,
	ConflictException,
} from '@nestjs/common';
import { Color, ColorFamily, Prisma } from '@prisma/client';

import { PrismaService }    from '../prisma/prisma.service';
import { ExportService }    from '../common/export/export.service';
import { CreateColorDto }   from './dto/create-color.dto';
import { UpdateColorDto }   from './dto/update-color.dto';
import { FilterColorsDto }  from './dto/filter-colors.dto';

export type ColorWithCount = Color & {
	_count	: {
		variants	: number;
	};
};

@Injectable()
export class ColorsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly exportService: ExportService,
	) {}

	#buildWhereClause( filters?: FilterColorsDto ): Prisma.ColorWhereInput {
		const andConditions: Prisma.ColorWhereInput[] = [];

		if ( filters?.status !== 'ALL' ) {
			andConditions.push({ isActive: filters?.status !== 'INACTIVE' });
		}

		if ( filters?.colorFamily && filters.colorFamily !== 'ALL' ) {
			andConditions.push({ colorFamily: filters.colorFamily as ColorFamily });
		}

		if ( filters?.query ) {
			const q: string = filters.query.trim();
			andConditions.push({
				OR	: [
					{ name	: { contains: q, mode: 'insensitive' } },
					{ hex	: { contains: q, mode: 'insensitive' } },
				],
			});
		}

		return andConditions.length > 0 ? { AND: andConditions } : {};
	}

	async findAll( filters?: FilterColorsDto ): Promise<ColorWithCount[]> {
		const where: Prisma.ColorWhereInput = this.#buildWhereClause( filters );

		return await this.prisma.color.findMany({
			where,
			include	: {
				_count	: {
					select	: {
						variants	: true,
					},
				},
			},
			orderBy	: { name: 'asc' },
		});
	}

	async findOne( idOrName: string ): Promise<ColorWithCount> {
		const color: ColorWithCount | null = await this.prisma.color.findFirst({
			where	: {
				OR	: [
					{ id	: idOrName },
					{ name	: { equals: idOrName, mode: 'insensitive' } },
				],
			},
			include	: {
				_count	: {
					select	: {
						variants	: true,
					},
				},
			},
		});

		if ( !color ) {
			throw new NotFoundException( `Color '${ idOrName }' no encontrado` );
		}

		return color;
	}

	async create( dto: CreateColorDto ): Promise<ColorWithCount> {
		const existing: Color | null = await this.prisma.color.findFirst({
			where	: {
				name	: { equals: dto.name.trim(), mode: 'insensitive' },
			},
		});

		if ( existing ) {
			throw new ConflictException( `Ya existe un color registrado con el nombre '${ dto.name }'` );
		}

		return await this.prisma.color.create({
			data	: {
				name		: dto.name.trim(),
				colorFamily	: dto.colorFamily,
				hex			: dto.hex.toUpperCase(),
				isActive	: dto.isActive ?? true,
			},
			include	: {
				_count	: {
					select	: {
						variants	: true,
					},
				},
			},
		});
	}

	async update( id: string, dto: UpdateColorDto ): Promise<ColorWithCount> {
		await this.findOne( id );

		if ( dto.name ) {
			const duplicate: Color | null = await this.prisma.color.findFirst({
				where	: {
					id		: { not: id },
					name	: { equals: dto.name.trim(), mode: 'insensitive' },
				},
			});

			if ( duplicate ) {
				throw new ConflictException( `Ya existe otro color con el nombre '${ dto.name }'` );
			}
		}

		return await this.prisma.color.update({
			where	: { id },
			data	: {
				...dto,
				name	: dto.name ? dto.name.trim() : undefined,
				hex		: dto.hex ? dto.hex.toUpperCase() : undefined,
			},
			include	: {
				_count	: {
					select	: {
						variants	: true,
					},
				},
			},
		});
	}

	async remove( id: string ): Promise<Color> {
		await this.findOne( id );

		const totalVariants: number = await this.prisma.productVariant.count({
			where	: { colorId: id },
		});

		if ( totalVariants > 0 ) {
			throw new BadRequestException(
				`No se puede eliminar el color porque está asignado a ${ totalVariants } variante(s). Reasigna o elimina las variantes primero.`,
			);
		}

		return await this.prisma.color.delete({
			where	: { id },
		});
	}

	async exportToExcel( filters?: FilterColorsDto ): Promise<Buffer> {
		const colors: ColorWithCount[] = await this.findAll( filters );

		return await this.exportService.generateExcel({
			sheetName	: 'Colores',
			columns		: [
				{ header: 'ID', key: 'id', width: 38 },
				{ header: 'Nombre Color', key: 'name', width: 28 },
				{ header: 'Familia', key: 'colorFamily', width: 18 },
				{ header: 'Hex', key: 'hex', width: 14 },
				{ header: 'Estado', key: 'isActive', width: 14 },
				{ header: 'Variantes Asociadas', key: 'totalVariants', width: 20 },
				{ header: 'Fecha Registro', key: 'createdAt', width: 18 },
			],
			data		: colors.map( ( c: ColorWithCount ) => ({
				id				: c.id,
				name			: c.name,
				colorFamily		: c.colorFamily,
				hex				: c.hex,
				isActive		: c.isActive ? 'Activo' : 'Inactivo',
				totalVariants	: c._count?.variants || 0,
				createdAt		: new Date( c.createdAt ).toLocaleDateString( 'es-CL' ),
			}) ),
		});
	}

	async exportToPdf( filters?: FilterColorsDto ): Promise<Buffer> {
		const colors: ColorWithCount[] = await this.findAll( filters );

		const totalVariants: number = colors.reduce(
			( sum: number, c: ColorWithCount ): number => sum + ( c._count?.variants || 0 ),
			0,
		);

		return await this.exportService.generatePdf({
			title	: 'REPORTE DE COLORES',
			stats	: [
				{ label: 'Total Colores', value: colors.length },
				{ label: 'Activos', value: colors.filter( ( c ) => c.isActive ).length },
				{ label: 'Inactivos', value: colors.filter( ( c ) => !c.isActive ).length },
				{ label: 'Total Variantes Vinculadas', value: totalVariants },
			],
			headers	: [ 'Nombre Color', 'Familia', 'Hex', 'Estado', 'Variantes', 'Fecha Registro' ],
			widths	: [ '26%', '18%', '14%', '12%', '12%', '18%' ],
			rows	: colors.map( ( c: ColorWithCount ) => [
				{ text: c.name, bold: true },
				{ text: c.colorFamily, color: '#475569' },
				{ text: c.hex, color: '#0F172A' },
				{
					text	: c.isActive ? 'Activo' : 'Inactivo',
					color	: c.isActive ? '#16A34A' : '#DC2626',
					bold	: true,
				},
				{ text: ( c._count?.variants || 0 ).toString(), alignment: 'center' },
				{ text: new Date( c.createdAt ).toLocaleDateString( 'es-CL' ) },
			] ),
		});
	}
}
