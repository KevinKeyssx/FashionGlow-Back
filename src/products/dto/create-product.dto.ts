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
	@IsString()
	@IsNotEmpty()
	tempId: string;

	@IsInt()
	@Min( 0 )
	position: number;

	@IsBoolean()
	isPrimary: boolean;
}

export class CreateProductImageMetaDto {
	@IsString()
	@IsNotEmpty()
	tempId: string;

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
	sizeId: string;

	@IsString()
	@IsNotEmpty()
	colorId: string;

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
