import { IsString, IsOptional } from 'class-validator';

export class FilterAttributeOptionsDto {
	@IsString()
	@IsOptional()
	query?: string;

	@IsString()
	@IsOptional()
	attributeId?: string;

	@IsString()
	@IsOptional()
	status?: 'ALL' | 'ACTIVE' | 'INACTIVE';

	@IsString()
	@IsOptional()
	sort?: string;
}
