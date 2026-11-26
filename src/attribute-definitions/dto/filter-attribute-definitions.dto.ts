import { IsString, IsOptional } from 'class-validator';

export class FilterAttributeDefinitionsDto {
	@IsString()
	@IsOptional()
	query?: string;

	@IsString()
	@IsOptional()
	status?: 'ALL' | 'ACTIVE' | 'INACTIVE';

	@IsString()
	@IsOptional()
	isFilterable?: 'ALL' | 'TRUE' | 'FALSE';

	@IsString()
	@IsOptional()
	sort?: string;
}
