import {
	IsString,
	IsNotEmpty,
	IsEnum,
	IsInt,
	IsOptional,
	IsBoolean,
	IsArray,
	Min,
	ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Gender } from '@prisma/client';

export class CreateVariantImageFileDto {
	@IsInt()
	@Min( 0 )
	fileIndex: number;

	@IsInt()
	@Min( 0 )
	position: number;

	@IsBoolean()
	isPrimary: boolean;

	@IsOptional()
	@IsString()
	altText?: string;
}

export class CreateProductImageMetaDto {
	@IsOptional()
	@IsString()
	altText?: string;
}

export class CreateProductVariantDto {
	@IsString()
	@IsNotEmpty()
	sku: string;

	@IsString()
	@IsNotEmpty()
	size: string;

	@IsInt()
	sizeOrder: number;

	@IsString()
	@IsNotEmpty()
	colorName: string;

	@IsString()
	@IsNotEmpty()
	colorFamily: string;

	@IsString()
	@IsNotEmpty()
	colorHex: string;

	@IsInt()
	@Min( 0 )
	stock: number;

	@IsOptional()
	@IsInt()
	@Min( 0 )
	price?: number;

	@IsOptional()
	@IsInt()
	@Min( 0 )
	discountPrice?: number;

	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type( () => CreateVariantImageFileDto )
	images?: CreateVariantImageFileDto[];
}

export class CreateProductDto {
	@IsString()
	@IsNotEmpty()
	subcategoryId: string;

	@IsString()
	@IsNotEmpty()
	brandId: string;

	@IsString()
	@IsNotEmpty()
	name: string;

	@IsString()
	@IsNotEmpty()
	slug: string;

	@IsString()
	@IsNotEmpty()
	description: string;

	@IsEnum( Gender )
	gender: Gender;

	@IsInt()
	basePrice: number;

	@IsOptional()
	@IsInt()
	discountPrice?: number;

	@IsInt()
	minEffectivePrice: number;

	@IsArray()
	@IsString({ each: true })
	searchKeywords: string[];

	@IsOptional()
	@IsBoolean()
	isFeatured?: boolean;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;

	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type( () => CreateProductImageMetaDto )
	images?: CreateProductImageMetaDto[];

	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type( () => CreateProductVariantDto )
	variants?: CreateProductVariantDto[];

	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	attributeOptionIds?: string[];
}
