import {
	IsString,
	IsNotEmpty,
	IsInt,
	IsOptional,
	IsBoolean,
	IsArray,
	Min,
	ValidateNested,
	ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateExistingVariantImageDto {
	@IsString()
	@IsNotEmpty()
	imageId: string;

	@IsOptional()
	@IsInt()
	@Min( 0 )
	position?: number;

	@IsOptional()
	@IsBoolean()
	isPrimary?: boolean;
}

export class CreateExistingVariantDto {
	@IsString()
	@IsNotEmpty()
	productId: string;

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
	@ValidateIf( ( _o: unknown, value: unknown ): boolean => value !== null )
	@IsInt()
	@Min( 0 )
	price?: number | null;

	@IsOptional()
	@ValidateIf( ( _o: unknown, value: unknown ): boolean => value !== null )
	@IsInt()
	@Min( 0 )
	discountPrice?: number | null;

	@IsOptional()
	@IsArray()
	@ValidateNested({ each: true })
	@Type( () => CreateExistingVariantImageDto )
	images?: CreateExistingVariantImageDto[];
}

export class UpdateExistingVariantDto {
	@IsOptional()
	@IsString()
	@IsNotEmpty()
	sku?: string;

	@IsOptional()
	@IsString()
	@IsNotEmpty()
	sizeId?: string;

	@IsOptional()
	@IsString()
	@IsNotEmpty()
	colorId?: string;

	@IsOptional()
	@IsInt()
	@Min( 0 )
	stock?: number;

	@IsOptional()
	@ValidateIf( ( _o: unknown, value: unknown ): boolean => value !== null )
	@IsInt()
	@Min( 0 )
	price?: number | null;

	@IsOptional()
	@ValidateIf( ( _o: unknown, value: unknown ): boolean => value !== null )
	@IsInt()
	@Min( 0 )
	discountPrice?: number | null;
}
