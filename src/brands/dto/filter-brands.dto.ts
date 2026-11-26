import { IsOptional, IsString, IsIn } from 'class-validator';

export class FilterBrandsDto {
	@IsOptional()
	@IsString()
	query?: string;

	@IsOptional()
	@IsIn( [ 'ALL', 'ACTIVE', 'INACTIVE' ] )
	status?: 'ALL' | 'ACTIVE' | 'INACTIVE';
}
