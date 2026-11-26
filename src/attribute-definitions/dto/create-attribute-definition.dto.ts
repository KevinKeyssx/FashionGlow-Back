import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';

export class CreateAttributeDefinitionDto {
	@IsString()
	@IsNotEmpty()
	name: string;

	@IsString()
	@IsNotEmpty()
	slug: string;

	@IsBoolean()
	@IsOptional()
	isFilterable?: boolean;

	@IsBoolean()
	@IsOptional()
	isActive?: boolean;
}
