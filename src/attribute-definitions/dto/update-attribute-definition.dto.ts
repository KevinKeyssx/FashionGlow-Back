import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateAttributeDefinitionDto {
	@IsString()
	@IsOptional()
	name?: string;

	@IsString()
	@IsOptional()
	slug?: string;

	@IsBoolean()
	@IsOptional()
	isFilterable?: boolean;

	@IsBoolean()
	@IsOptional()
	isActive?: boolean;
}
