import { Module }       from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { CommonModule }                 from './common/common.module';
import { PrismaModule }                 from './prisma/prisma.module';
import { CategoriesModule }             from './categories/categories.module';
import { SubcategoriesModule }          from './subcategories/subcategories.module';
import { BrandsModule }                 from './brands/brands.module';
import { ColorsModule }                 from './colors/colors.module';
import { SizesModule }                  from './sizes/sizes.module';
import { ProductsModule }               from './products/products.module';
import { VariantsModule }               from './variants/variants.module';
import { SeedModule }                   from './seed/seed.module';
import { AuthModule }                   from './auth/auth.module';
import { AttributeDefinitionsModule }   from './attribute-definitions/attribute-definitions.module';
import { AttributeOptionsModule }       from './attribute-options/attribute-options.module';


@Module({
	imports	: [
		ConfigModule.forRoot({
			isGlobal	: true,
		}),
		CommonModule,
		PrismaModule,
		AuthModule,
		CategoriesModule,
		SubcategoriesModule,
		BrandsModule,
		ColorsModule,
		SizesModule,
		ProductsModule,
		VariantsModule,
		AttributeDefinitionsModule,
		AttributeOptionsModule,
		SeedModule,
	],
	controllers	: [],
	providers	: [],
})

export class AppModule {}
