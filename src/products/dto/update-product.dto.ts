import { IsString, IsEnum, IsInt, IsOptional, IsBoolean, IsArray, ValidateIf } from 'class-validator';
import { Gender } from '@prisma/client';

export class UpdateProductDto {
	@IsOptional()
	@IsString()
	subcategoryId?: string;

	@IsOptional()
	@IsString()
	brandId?: string;

	@IsOptional()
	@IsString()
	name?: string;

	@IsOptional()
	@IsString()
	description?: string;

	@IsOptional()
	@IsEnum( Gender )
	gender?: Gender;

	@IsOptional()
	@IsInt()
	basePrice?: number;

	@IsOptional()
	@ValidateIf( ( _o: unknown, value: unknown ): boolean => value !== null )
	@IsInt()
	discountPrice?: number | null;

	@IsOptional()
	@IsInt()
	minEffectivePrice?: number;

	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	searchKeywords?: string[];

	@IsOptional()
	@IsBoolean()
	isFeatured?: boolean;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;

	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	attributeOptionIds?: string[];
}
