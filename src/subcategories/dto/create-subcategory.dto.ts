import {
	IsString,
	IsNotEmpty,
	IsOptional,
	IsBoolean,
	IsInt,
	IsArray,
	Min,
	ValidateIf,
} from 'class-validator';

export class CreateSubcategoryDto {
	@IsString()
	@IsNotEmpty()
	categoryId: string;

	@IsString()
	@IsNotEmpty()
	name: string;

	@IsString()
	@IsNotEmpty()
	slug: string;

	@IsOptional()
	@ValidateIf( ( _object: CreateSubcategoryDto, value: unknown ): boolean => value !== null && value !== undefined )
	@IsInt()
	@Min( 0 )
	sortOrder?: number | null;

	@IsOptional()
	@IsBoolean()
	isActive?: boolean;

	@IsOptional()
	@IsArray()
	@IsString({ each: true })
	@IsNotEmpty({ each: true })
	sizeIds?: string[];
}
