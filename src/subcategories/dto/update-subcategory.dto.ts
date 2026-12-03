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

export class UpdateSubcategoryDto {
	@IsOptional()
	@IsString()
	categoryId?: string;

	@IsOptional()
	@IsString()
	name?: string;

	@IsOptional()
	@IsString()
	slug?: string;

	@IsOptional()
	@ValidateIf( ( _object: UpdateSubcategoryDto, value: unknown ): boolean => value !== null && value !== undefined )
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
