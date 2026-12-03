import { IsOptional, IsString, IsIn } from 'class-validator';

export class FilterSizesDto {
	@IsOptional()
	@IsString()
	query?: string;

	@IsOptional()
	@IsIn( [ 'ALL', 'ACTIVE', 'INACTIVE' ] )
	status?: 'ALL' | 'ACTIVE' | 'INACTIVE';

	@IsOptional()
	@IsString()
	subcategoryId?: string;

	@IsOptional()
	@IsString()
	subcategorySlug?: string;
}
