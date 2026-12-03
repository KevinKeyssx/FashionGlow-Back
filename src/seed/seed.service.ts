import { Injectable, Logger, ForbiddenException } from '@nestjs/common';

import { MOCK_SIZES, MOCK_SUBCATEGORY_SIZES }           from './data/sizes';
import { MOCK_CATEGORIES, MOCK_SUBCATEGORIES }          from './data/categories';
import { MOCK_ATTRIBUTE_DEFS, MOCK_ATTRIBUTE_OPTIONS }  from './data/attributes';
import { PrismaService }                                from '../prisma/prisma.service';
import { MOCK_BRANDS }                                  from './data/brands';
import { MOCK_COLORS }                                  from './data/colors';
import { MOCK_PRODUCTS }                                from './data/products';
import { MOCK_VARIANTS }                                from './data/variants';
import { MOCK_IMAGES }                                  from './data/images';
import { MOCK_VARIANT_IMAGES }                          from './data/variant-images';
import { MOCK_PRODUCT_ATTRIBUTES }                      from './data/product-attributes';
import { MOCK_USERS }                                   from './data/users';


export interface SeedResult {
	success		: boolean;
	message		: string;
	timestamp	: string;
	details?	: {
		brands					: number;
		categories				: number;
		subcategories			: number;
		attributeDefinitions	: number;
		attributeOptions		: number;
		colors					: number;
		sizes					: number;
		subcategorySizes		: number;
		products				: number;
		variants				: number;
		images					: number;
		variantImages			: number;
		productAttributes		: number;
	};
}


export interface UserSeedResult {
	success		: boolean;
	message		: string;
	timestamp	: string;
	details?	: {
		users	: number;
	};
}


@Injectable()
export class SeedService {
	private readonly logger = new Logger( SeedService.name );

	constructor( private readonly prisma: PrismaService ) {}

	private checkEnvironment(): void {
		if ( process.env.NODE_ENV === 'production' ) {
			throw new ForbiddenException( 'Los servicios de seed están estrictamente deshabilitados en entorno de producción' );
		}
	}

	async clear(): Promise<SeedResult> {
		this.checkEnvironment();
		this.logger.log( 'Iniciando limpieza de la base de datos...' );

		await this.prisma.productAttribute.deleteMany();
		await this.prisma.variantImage.deleteMany();
		await this.prisma.productImage.deleteMany();
		await this.prisma.productVariant.deleteMany();
		await this.prisma.product.deleteMany();
		await this.prisma.subcategorySize.deleteMany();
		await this.prisma.size.deleteMany();
		await this.prisma.color.deleteMany();
		await this.prisma.attributeOption.deleteMany();
		await this.prisma.attributeDefinition.deleteMany();
		await this.prisma.subcategory.deleteMany();
		await this.prisma.category.deleteMany();
		await this.prisma.brand.deleteMany();

		this.logger.log( 'Limpieza completada con éxito.' );

		return {
			success		: true,
			message		: 'Base de datos vaciada con éxito',
			timestamp	: new Date().toISOString(),
		};
	}

	async populate(): Promise<SeedResult> {
		this.checkEnvironment();
		this.logger.log( 'Iniciando carga de datos de seed...' );

		await this.clear();

		const brands = await this.prisma.brand.createMany({
			data	: MOCK_BRANDS,
		});

		const categories = await this.prisma.category.createMany({
			data	: MOCK_CATEGORIES,
		});

		const subcategories = await this.prisma.subcategory.createMany({
			data	: MOCK_SUBCATEGORIES,
		});

		const attributeDefs = await this.prisma.attributeDefinition.createMany({
			data	: MOCK_ATTRIBUTE_DEFS,
		});

		const attributeOpts = await this.prisma.attributeOption.createMany({
			data	: MOCK_ATTRIBUTE_OPTIONS,
		});

		const colors = await this.prisma.color.createMany({
			data	: MOCK_COLORS,
		});

		const sizes = await this.prisma.size.createMany({
			data	: MOCK_SIZES,
		});

		const subcategorySizes = await this.prisma.subcategorySize.createMany({
			data	: MOCK_SUBCATEGORY_SIZES,
		});

		const mappedProducts = MOCK_PRODUCTS.map( ( p ) => ({
			...p,
			createdAt	: new Date( p.createdAt ),
		}) );

		const products = await this.prisma.product.createMany({
			data	: mappedProducts,
		});

		const variants = await this.prisma.productVariant.createMany({
			data	: MOCK_VARIANTS,
		});

		const images = await this.prisma.productImage.createMany({
			data	: MOCK_IMAGES,
		});

		const variantImages = await this.prisma.variantImage.createMany({
			data	: MOCK_VARIANT_IMAGES,
		});

		const productAttrs = await this.prisma.productAttribute.createMany({
			data	: MOCK_PRODUCT_ATTRIBUTES,
		});

		this.logger.log( `Carga completada: ${ products.count } productos, ${ variants.count } variantes, ${ colors.count } colores, ${ sizes.count } tallas.` );

		return {
			success		: true,
			message		: 'Datos de prueba insertados con éxito',
			timestamp	: new Date().toISOString(),
			details		: {
				brands					: brands.count,
				categories				: categories.count,
				subcategories			: subcategories.count,
				attributeDefinitions	: attributeDefs.count,
				attributeOptions		: attributeOpts.count,
				colors					: colors.count,
				sizes					: sizes.count,
				subcategorySizes		: subcategorySizes.count,
				products				: products.count,
				variants				: variants.count,
				images					: images.count,
				variantImages			: variantImages.count,
				productAttributes		: productAttrs.count,
			},
		};
	}

	async reset(): Promise<SeedResult> {
		return await this.populate();
	}

	async clearUsers(): Promise<UserSeedResult> {
		this.checkEnvironment();
		this.logger.log( 'Iniciando limpieza de usuarios...' );

		const deleted = await this.prisma.user.deleteMany();

		this.logger.log( `Limpieza de usuarios completada: ${ deleted.count } eliminados.` );

		return {
			success		: true,
			message		: 'Usuarios eliminados con éxito',
			timestamp	: new Date().toISOString(),
			details		: {
				users	: deleted.count,
			},
		};
	}

	async populateUsers(): Promise<UserSeedResult> {
		this.checkEnvironment();
		this.logger.log( 'Iniciando carga de usuarios de seed...' );

		const created = await this.prisma.user.createMany({
			data			: MOCK_USERS,
			skipDuplicates	: true,
		});

		this.logger.log( `Carga de usuarios completada: ${ created.count } usuarios insertados.` );

		return {
			success		: true,
			message		: 'Usuarios de prueba insertados con éxito',
			timestamp	: new Date().toISOString(),
			details		: {
				users	: created.count,
			},
		};
	}

	async resetUsers(): Promise<UserSeedResult> {
		this.checkEnvironment();
		await this.clearUsers();
		return await this.populateUsers();
	}
}
