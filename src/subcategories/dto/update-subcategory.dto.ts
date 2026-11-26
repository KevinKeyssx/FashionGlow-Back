import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateSubcategoryDto {
	@IsString()
	@IsOptional()
	categoryId?: string;

	@IsString()
	@IsOptional()
	name?: string;

	@IsString()
	@IsOptional()
	slug?: string;

	@IsBoolean()
	@IsOptional()
	isActive?: boolean;
}
