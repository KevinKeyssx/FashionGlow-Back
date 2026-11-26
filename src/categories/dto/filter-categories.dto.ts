import { IsString, IsOptional } from 'class-validator';

export class FilterCategoriesDto {
	@IsString()
	@IsOptional()
	query?: string;

	@IsString()
	@IsOptional()
	status?: 'ALL' | 'ACTIVE' | 'INACTIVE';

	@IsString()
	@IsOptional()
	hasSubcategories?: 'ALL' | 'WITH' | 'WITHOUT';
}
