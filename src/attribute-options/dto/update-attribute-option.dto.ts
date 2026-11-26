import { IsString, IsOptional, IsBoolean } from 'class-validator';

export class UpdateAttributeOptionDto {
	@IsString()
	@IsOptional()
	attributeId?: string;

	@IsString()
	@IsOptional()
	displayValue?: string;

	@IsString()
	@IsOptional()
	filterSlug?: string;

	@IsBoolean()
	@IsOptional()
	isActive?: boolean;
}
