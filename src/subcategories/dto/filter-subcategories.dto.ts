import { IsString, IsOptional } from 'class-validator';

export class FilterSubcategoriesDto {
	@IsString()
	@IsOptional()
	query?: string;

	@IsString()
	@IsOptional()
	categoryId?: string;

	@IsString()
	@IsOptional()
	status?: 'ALL' | 'ACTIVE' | 'INACTIVE';
}
